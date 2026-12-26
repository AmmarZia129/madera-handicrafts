import { NextResponse } from 'next/server';
import { getProducts } from '@/lib/data';
import { initialPaymentStatus, makeOrderNumber } from '@/lib/order-status';
import { computeTotals, type CouponDef } from '@/lib/pricing';
import { getServiceSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { DEFAULT_SETTINGS, type Order, type PaymentMethod } from '@/lib/types';

// POST /api/orders — creates an order. Prices are ALWAYS recomputed here from
// product data (database or labelled sample catalogue). Any price/total sent
// by the browser is ignored. Payment is never auto-marked Paid: submitting a
// transaction reference only moves it to "Under review" for manual checking.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }

  const items = Array.isArray(body.items) ? body.items as { productId: string; qty: number }[] : [];
  const customerName = String(body.customerName || '').trim();
  const phone = String(body.phone || '').trim();
  const address = String(body.address || '').trim();
  const city = String(body.city || '').trim();
  const paymentMethod = String(body.paymentMethod || 'cod') as PaymentMethod;
  if (!items.length) return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
  if (!customerName || phone.replace(/\D/g, '').length < 10 || !address || !city) {
    return NextResponse.json({ error: 'Please fill in your name, a valid phone number, address and city.' }, { status: 400 });
  }
  if (!['easypaisa', 'sadapay', 'bank_transfer', 'cod'].includes(paymentMethod)) {
    return NextResponse.json({ error: 'Please choose a payment method.' }, { status: 400 });
  }

  const { products } = await getProducts();
  const lines: Order['items'] = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId && p.published);
    if (!product) return NextResponse.json({ error: 'One of the items is no longer available.' }, { status: 400 });
    let qty = Math.max(1, Math.floor(Number(item.qty) || 1));
    if (product.availability === 'one_of_a_kind') qty = 1;
    if (product.availability !== 'made_to_order' && product.stock < qty) {
      return NextResponse.json({ error: `"${product.name}" does not have enough stock.` }, { status: 400 });
    }
    lines.push({ productId: product.id, name: product.name, unitPrice: product.price, qty, lineTotal: product.price * qty });
  }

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
  };

  if (service) {
    const { data: inserted, error } = await service.from('orders').insert({
      order_number: order.orderNumber, customer_name: customerName, phone, email: order.email || null,
      address, city, notes: order.notes || null, subtotal: order.subtotal, discount: order.discount,
      shipping: order.shipping, total: order.total, coupon_code: order.couponCode,
      payment_method: paymentMethod, payment_status: order.paymentStatus, status: order.status, utm,
      user_id: body.userId ? String(body.userId) : null,
    }).select('id').single();
    if (error || !inserted) return NextResponse.json({ error: 'Could not place the order. Please try again or order via WhatsApp.' }, { status: 500 });
    order.id = inserted.id;
    await service.from('order_items').insert(lines.map((l) => ({
      order_id: inserted.id, product_id: l.productId, product_name: l.name, unit_price: l.unitPrice, qty: l.qty, line_total: l.lineTotal,
    })));
    await service.from('payments').insert({
      order_id: inserted.id, method: paymentMethod, status: order.paymentStatus,
      amount: order.total, transaction_reference: transactionReference,
    });
    // Best-effort stock decrement for stocked / one-of-a-kind pieces.
    for (const l of lines) {
      const product = products.find((p) => p.id === l.productId);
      if (product && product.availability !== 'made_to_order') {
        await service.from('products').update({ stock: Math.max(0, product.stock - l.qty) }).eq('id', l.productId);
      }
    }
  }

  return NextResponse.json({ order });
}
