import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { rateLimit } from '@/lib/rate-limit';
import { notifyNewOrder } from '@/lib/email';
import { bounded, isEmail } from '@/lib/validation';
import { getProducts } from '@/lib/data';
import { initialPaymentStatus, makeOrderNumber } from '@/lib/order-status';
import { computeTotals, type CouponDef } from '@/lib/pricing';
import { getServiceSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { DEFAULT_SETTINGS, type Order, type PaymentMethod } from '@/lib/types';
import { loadMarketConfig } from '@/lib/market-config-server';
import {
  buildSnapshot, countryDef, eligiblePaymentMethods, marketForCountry, pkrMajorToMinor,
  shippingOptions, validIntlPhone, validPostal, type CurrencyCode, type LanguageCode,
} from '@/lib/markets';

// POST /api/orders — creates an order. Prices are ALWAYS recomputed here from
// product data (database or labelled sample catalogue). Any price/total sent
// by the browser is ignored. Payment is never auto-marked Paid: submitting a
// transaction reference only moves it to "Under review" for manual checking.
export async function POST(req: Request) {
  if (!(await rateLimit(req, 'orders', 10, 600))) return NextResponse.json({ error: 'Too many orders. Please wait a few minutes.' }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }

  const items = Array.isArray(body.items) ? body.items as { productId: string; qty: number }[] : [];
  const customerName = bounded(body.customerName, 120);
  const phone = bounded(body.phone, 32);
  const address = bounded(body.address, 300);
  const city = bounded(body.city, 80);
  const paymentMethod = String(body.paymentMethod || 'cod') as PaymentMethod;
  if (items.length > 50) return NextResponse.json({ error: 'Too many items.' }, { status: 400 });
  if (body.email && !isEmail(bounded(body.email,254))) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 });
  if (!items.length) return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
  if (!customerName || !validIntlPhone(phone) || !address || !city) {
    return NextResponse.json({ error: 'Please fill in your name, a valid phone number, address and city.' }, { status: 400 });
  }
  if (!['easypaisa', 'sadapay', 'bank_transfer', 'cod', 'payoneer', 'nsave'].includes(paymentMethod)) {
    return NextResponse.json({ error: 'Please choose a payment method.' }, { status: 400 });
  }

  const { products } = await getProducts();
  const lines: Order['items'] = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId && p.published);
    if (!product) return NextResponse.json({ error: 'One of the items is no longer available.' }, { status: 400 });
    let qty = Math.min(99, Math.max(1, Math.floor(Number(item.qty) || 1)));
    if (product.availability === 'one_of_a_kind') qty = 1;
    if (product.availability !== 'made_to_order' && product.stock < qty) {
      return NextResponse.json({ error: `"${product.name}" does not have enough stock.` }, { status: 400 });
    }
    lines.push({ productId: product.id, name: product.name, unitPrice: product.price, qty, lineTotal: product.price * qty });
  }

  // aggregate duplicate product lines so stock checks are exact
  const agg = new Map<string, Order['items'][number]>();
  for (const l of lines) { const e = agg.get(l.productId); if (e) { e.qty += l.qty; e.lineTotal = e.unitPrice * e.qty; } else agg.set(l.productId, { ...l }); }
  lines.length = 0; lines.push(...agg.values());
  const service = getServiceSupabase();
  // Shipping settings + coupons: from the database in production. In demo
  // mode only, bounded client settings are accepted so the demo admin's
  // shipping rates can be previewed — demo orders are local-only, not sales.
  let shippingFlat = DEFAULT_SETTINGS.shippingFlat;
  let freeShippingThreshold = DEFAULT_SETTINGS.freeShippingThreshold;
  let coupons: CouponDef[] | undefined;
  if (service) {
    const { data: settingRows } = await service.from('settings').select('key,value');
    for (const row of settingRows || []) {
      if (row.key === 'shipping_flat') shippingFlat = Number(row.value) || shippingFlat;
      if (row.key === 'free_shipping_threshold') freeShippingThreshold = Number(row.value) || freeShippingThreshold;
    }
    const { data: couponRows } = await service.from('coupons').select('*').eq('active', true);
    if (couponRows) coupons = couponRows.map((c) => ({ code: c.code, type: c.type, value: Number(c.value), minSubtotal: c.min_subtotal ? Number(c.min_subtotal) : undefined, active: true }));
  } else if (!isSupabaseConfigured && body.demoSettings && typeof body.demoSettings === 'object') {
    const ds = body.demoSettings as { shippingFlat?: number; freeShippingThreshold?: number };
    if (Number.isFinite(ds.shippingFlat)) shippingFlat = Math.min(5000, Math.max(0, Number(ds.shippingFlat)));
    if (Number.isFinite(ds.freeShippingThreshold)) freeShippingThreshold = Math.min(500000, Math.max(0, Number(ds.freeShippingThreshold)));
  }

  const totals = computeTotals(lines, {
    couponCode: body.couponCode ? String(body.couponCode) : null,
    coupons, shippingFlat, freeShippingThreshold,
  });
  // ---- International markets: server validates destination, shipping and
  // payment eligibility from admin config; browser totals are never trusted.
  const { config } = await loadMarketConfig();
  const shippingCountry = String(body.shippingCountry || 'PK').toUpperCase();
  const marketCountry = String(body.marketCountry || shippingCountry).toUpperCase();
  const displayCurrency = (String(body.displayCurrency || 'PKR').toUpperCase()) as CurrencyCode;
  const language = (body.language === 'ur' ? 'ur' : 'en') as LanguageCode;
  if (!countryDef(shippingCountry)) return NextResponse.json({ error: 'Please choose a valid shipping country.' }, { status: 400 });
  if (!validPostal(shippingCountry, String(body.postalCode || ''))) {
    return NextResponse.json({ error: `Please enter a valid postal code for ${countryDef(shippingCountry)?.name}.` }, { status: 400 });
  }
  const market = marketForCountry(config, shippingCountry);
  const weightGrams = lines.reduce((sum, l) => {
    const prod = products.find((x) => x.id === l.productId);
    return sum + (prod?.packedWeightGrams || config.defaultPackedWeightGrams) * l.qty;
  }, 0);
  if (!market || weightGrams > config.oversizedWeightGrams) {
    return NextResponse.json({ error: 'We cannot calculate shipping for this destination/order yet — please request a quote on WhatsApp. No price has been invented.' }, { status: 400 });
  }
  const shipOpts = shippingOptions(config, shippingCountry, weightGrams, pkrMajorToMinor(totals.subtotal - totals.discount));
  const shipping = shipOpts.find((o) => o.service === body.shippingService) || shipOpts[0];
  if (!shipping) return NextResponse.json({ error: 'We do not ship to this country yet — please request a quote on WhatsApp.' }, { status: 400 });
  if (shippingCountry !== marketCountry && body.confirmedMismatch !== true) {
    return NextResponse.json({ error: 'Shipping country differs from your selected market. Please confirm the recalculated total.', code: 'CONFIRM_MISMATCH' }, { status: 409 });
  }
  const eligible = eligiblePaymentMethods(config, shippingCountry, pkrMajorToMinor(totals.total));
  const paymentConfig = eligible.find((m) => m.id === paymentMethod);
  if (!paymentConfig) {
    return NextResponse.json({ error: 'That payment method is not available for this country/order. Please choose another method.' }, { status: 400 });
  }
  const snapshot = buildSnapshot({
    config, market, shippingCountry, displayCurrency, paymentCurrency: paymentConfig.paymentCurrency,
    items: lines.map((l) => ({ slug: products.find((x) => x.id === l.productId)?.slug || l.productId, pricePkrMajor: l.unitPrice, qty: l.qty })),
    couponDiscountMinorPkr: pkrMajorToMinor(totals.discount), shipping, language,
  });
  // PKR order totals now reflect snapshot (intl packaging + zone shipping).
  totals.shipping = snapshot.shippingMinorPkr / 100;
  totals.total = snapshot.totalMinorPkr / 100;
  const transactionReference = body.transactionReference ? String(body.transactionReference).trim().slice(0, 80) : null;
  const utm = (body.utm && typeof body.utm === 'object')
    ? Object.fromEntries(Object.entries(body.utm as Record<string, unknown>).slice(0, 8).map(([k, v]) => [k.slice(0, 40), String(v).slice(0, 160)]))
    : {};

  const order: Order = {
    id: crypto.randomUUID(), orderNumber: makeOrderNumber(), createdAt: new Date().toISOString(),
    customerName, phone, email: body.email ? String(body.email).trim() : undefined,
    address, city, notes: body.notes ? String(body.notes).slice(0, 500) : undefined,
    items: lines, subtotal: totals.subtotal, discount: totals.discount, shipping: totals.shipping, total: totals.total,
    couponCode: totals.couponApplied ? String(body.couponCode).toUpperCase() : null,
    paymentMethod, paymentStatus: initialPaymentStatus(paymentMethod, transactionReference),
    transactionReference, status: 'Placed', utm, demo: !service,
    country: shippingCountry, currency: snapshot.paymentCurrency, snapshot,
  };

  if (service) {
    // User ID from server session only — never from the request body.
    let sessionUserId: string | null = null;
    try {
      const jar = cookies();
      const authClient = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: { getAll: () => jar.getAll(), setAll: () => {} },
      });
      const { data } = await authClient.auth.getUser();
      sessionUserId = data.user?.id ?? null;
    } catch { sessionUserId = null; }
    const payload = {
      order_number: order.orderNumber, user_id: sessionUserId, customer_name: customerName, phone,
      email: order.email || null, address, city, notes: order.notes || null,
      subtotal: order.subtotal, discount: order.discount, shipping: order.shipping, total: order.total,
      coupon_code: order.couponCode, payment_method: paymentMethod, payment_status: order.paymentStatus,
      utm, country: shippingCountry, currency: snapshot.paymentCurrency,
      postal_code: bounded(body.postalCode, 20) || null, state: bounded(body.state, 80) || null,
      transaction_reference: transactionReference,
      items: lines.map((l) => ({ product_id: l.productId, product_name: l.name, unit_price: l.unitPrice, qty: l.qty, line_total: l.lineTotal })),
      snapshot_row: { market_id: snapshot.marketId, shipping_country: snapshot.shippingCountry,
        display_currency: snapshot.displayCurrency, payment_currency: snapshot.paymentCurrency,
        exchange_rate_micro_pkr_per_unit: snapshot.exchangeRateMicroPkrPerUnit,
        rate_is_sample: snapshot.rateIsSample, snapshot },
    };
    let insertedId: string | null = null;
    for (let attempt = 0; attempt < 5 && !insertedId; attempt++) {
      if (attempt > 0) { order.orderNumber = makeOrderNumber(); payload.order_number = order.orderNumber; }
      const { data, error } = await service.rpc('create_order_atomic', { p: payload });
      if (!error && data) { insertedId = String(data); break; }
      const msg = error?.message || '';
      if (error?.code === '23505' || msg.includes('orders_order_number')) continue; // collision: retry new number
      if (msg.includes('INSUFFICIENT_STOCK')) return NextResponse.json({ error: 'One of the items just sold out. Please review your cart.' }, { status: 409 });
      if (msg.includes('ITEM_UNAVAILABLE') || msg.includes('PRICE_CHANGED')) return NextResponse.json({ error: 'An item or price just changed. Please review your cart and try again.' }, { status: 409 });
      return NextResponse.json({ error: 'Could not place the order. Please try again or order via WhatsApp.' }, { status: 500 });
    }
    if (!insertedId) return NextResponse.json({ error: 'Could not place the order. Please try again.' }, { status: 500 });
    order.id = insertedId;
  }

  const email = service ? await notifyNewOrder(order) : { admin: { status: 'skipped', detail: 'Demo mode: no email sent.' }, customer: { status: 'skipped', detail: 'Demo mode: no email sent.' } };
  return NextResponse.json({ order, email });
}
