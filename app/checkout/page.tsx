'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Banknote, Building2, Globe, Smartphone, Wallet } from 'lucide-react';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { demoOrders, getBrowserSupabaseSafe, localSettings, storedUtm, useCart } from '@/lib/checkout-helpers';
import { computeTotals } from '@/lib/pricing';
import { isSupabaseConfigured, whatsappLink } from '@/lib/supabase';
import { DEFAULT_SETTINGS, type PaymentMethod, type StoreSettings } from '@/lib/types';
import { useMarket } from '@/components/MarketProvider';
import MarketSelector from '@/components/MarketSelector';
import {
  COUNTRIES, buildSnapshot, countryDef, eligiblePaymentMethods, flagEmoji, formatMinor,
  marketForCountry, pkrMajorToMinor, shippingOptions, validIntlPhone, validPostal,
} from '@/lib/markets';

const ICONS: Record<string, React.ReactNode> = {
  easypaisa: <Smartphone size={18} />, sadapay: <Wallet size={18} />, bank_transfer: <Building2 size={18} />,
  cod: <Banknote size={18} />, payoneer: <Globe size={18} />, nsave: <Globe size={18} />,
};

function CheckoutForm() {
  const cart = useCart();
  const router = useRouter();
  const params = useSearchParams();
  const { config, pref, formatPkr, canShipTo, tr } = useMarket();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [method, setMethod] = useState<PaymentMethod>('cod');
  const [coupon, setCoupon] = useState(params.get('coupon') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shipCountry, setShipCountry] = useState('');
  const [service, setService] = useState<'standard' | 'express'>('standard');
  const [confirmedMismatch, setConfirmedMismatch] = useState(false);
  const [form, setForm] = useState({ customerName: '', phone: '', email: '', address: '', city: '', state: '', postalCode: '', notes: '', transactionReference: '' });
  useEffect(() => { setSettings(localSettings.get()); }, []);
  useEffect(() => { if (!shipCountry) setShipCountry(pref.country); }, [pref.country, shipCountry]);

  const country = shipCountry || pref.country;
  const market = marketForCountry(config, country);
  const base = computeTotals(cart.items.map((i) => ({ unitPrice: i.price, qty: i.qty })),
    { couponCode: coupon, shippingFlat: settings.shippingFlat, freeShippingThreshold: settings.freeShippingThreshold });
  const weight = config.defaultPackedWeightGrams * Math.max(1, cart.count);
  const oversized = weight > config.oversizedWeightGrams;
  const options = useMemo(() => shippingOptions(config, country, weight, pkrMajorToMinor(base.subtotal - base.discount)),
    [config, country, weight, base.subtotal, base.discount]);
  const shipping = options.find((o) => o.service === service) || options[0];
  const supported = canShipTo(country) && Boolean(shipping) && !oversized;
  const methods = eligiblePaymentMethods(config, country, pkrMajorToMinor(base.total));
  const selected = methods.find((m) => m.id === method) || methods[0];
  const snapshot = market && shipping && selected ? buildSnapshot({
    config, market, shippingCountry: country, displayCurrency: pref.currency,
    paymentCurrency: selected.paymentCurrency,
    items: cart.items.map((i) => ({ slug: i.slug, pricePkrMajor: i.price, qty: i.qty })),
    couponDiscountMinorPkr: pkrMajorToMinor(base.discount), shipping, language: pref.language,
  }) : null;
  const mismatch = country !== pref.country;
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!supported) { setError(tr('unsupported')); return; }
    if (!selected) { setError('No payment method is available for this country yet. Please ask us on WhatsApp.'); return; }
    if (mismatch && !confirmedMismatch) { setError('Shipping country differs from your selected market — please confirm the recalculated total.'); return; }
    if (!validIntlPhone(form.phone)) { setError('Please enter a valid international phone number with country code.'); return; }
    if (!validPostal(country, form.postalCode)) { setError(`Please enter a valid postal code for ${countryDef(country)?.name} (${countryDef(country)?.postalHint || 'required'}).`); return; }
    setBusy(true);
    try {
      let userId: string | undefined;
      if (isSupabaseConfigured) {
        const sb = getBrowserSupabaseSafe();
        const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
        userId = data.user?.id;
      }
      const res = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, paymentMethod: selected.id, couponCode: coupon || null, userId,
          items: cart.items.map((i) => ({ productId: i.productId, qty: i.qty })),
          utm: storedUtm(), shippingCountry: country, marketCountry: pref.country,
          displayCurrency: pref.currency, shippingService: shipping?.service, language: pref.language,
          confirmedMismatch,
          demoSettings: isSupabaseConfigured ? undefined : { shippingFlat: settings.shippingFlat, freeShippingThreshold: settings.freeShippingThreshold },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not place the order.');
      if (data.order.demo) demoOrders.add(data.order);
      sessionStorage.setItem('madera_last_order', JSON.stringify(data.order));
      cart.clear();
      router.push('/checkout/success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  if (cart.items.length === 0) return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-4xl">Nothing to check out yet</h1>
      <Link href="/shop" className="btn-primary mt-6">Browse the shop</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">{tr('checkout')}</h1><MarketSelector />
      </div>
      <p className="mt-2 text-walnut-muted">Guest checkout — no account needed. Prices in {pref.currency}; payment currency is shown before you confirm.</p>
      {market?.announcement && <p className="mt-3 rounded-xl bg-cream/70 p-3 text-sm">{market.announcement}</p>}
      <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr,360px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-2xl">Delivery details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="name">Full name *</label><input id="name" required value={form.customerName} onChange={(e) => set('customerName', e.target.value)} /></div>
              <div><label htmlFor="phone">Phone / WhatsApp (with country code) *</label>
                <input id="phone" required placeholder={`${countryDef(country)?.dial || '+92'} …`} value={form.phone} onChange={(e) => set('phone', e.target.value)} /></div>
              <div><label htmlFor="email">Email (optional)</label><input id="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
              <div><label htmlFor="shipCountry">{tr('shippingTo')} *</label>
                <select id="shipCountry" value={country} onChange={(e) => { setShipCountry(e.target.value); setConfirmedMismatch(false); }}>
                  {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{flagEmoji(c.code)} {c.name}{canShipTo(c.code) ? '' : ' (quote only)'}</option>)}
                </select></div>
              <div><label htmlFor="city">City *</label><input id="city" required value={form.city} onChange={(e) => set('city', e.target.value)} /></div>
              <div><label htmlFor="state">{country === 'US' ? 'State' : country === 'PK' ? 'Province' : 'State / Province / County'}</label>
                <input id="state" value={form.state} onChange={(e) => set('state', e.target.value)} /></div>
              <div><label htmlFor="postal">{country === 'US' ? 'ZIP code' : 'Postal code'}{countryDef(country)?.postalPattern ? ' *' : ''}</label>
                <input id="postal" value={form.postalCode} placeholder={countryDef(country)?.postalHint || ''} onChange={(e) => set('postalCode', e.target.value)} /></div>
              <div className="sm:col-span-2"><label htmlFor="address">Full address *</label><textarea id="address" required rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} /></div>
              <div className="sm:col-span-2"><label htmlFor="notes">Order notes (optional)</label><textarea id="notes" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></div>
            </div>
            {!supported && (
              <div className="mt-4 rounded-xl bg-red-50 p-3.5 text-sm text-red-800">
                {oversized ? 'This order is oversized for standard rates — please request a shipping quote; we will not invent a price.' : tr('unsupported')}
                <a className="ml-2 font-semibold underline" target="_blank" rel="noreferrer"
                  href={whatsappLink(`Assalam-o-Alaikum Madera Handicrafts, please quote shipping to ${countryDef(country)?.name} for: ${cart.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}`)}>
                  Request a quote on WhatsApp</a>
              </div>
            )}
            {supported && options.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold">Shipping service</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {options.map((o) => (
                    <button type="button" key={o.rateId} onClick={() => setService(o.service)}
                      className={`rounded-xl border p-3 text-left text-sm ${shipping?.rateId === o.rateId ? 'border-gold bg-cream/60' : 'border-gold/30'}`}>
                      <span className="font-semibold capitalize">{o.service}</span> · {o.minorPkr === 0 ? 'Free' : formatPkr(o.minorPkr / 100)}
                      <span className="block text-xs text-walnut-muted">Estimated {o.minDays}–{o.maxDays} days after production{o.isSample ? ' · sample rate, confirmed before dispatch' : ''}</span>
                    </button>
                  ))}
                </div>
                {shipping?.customsNote && <p className="mt-2 text-xs text-walnut-muted">{shipping.customsNote}</p>}
                {market?.taxNote && <p className="mt-1 text-xs text-walnut-muted">{market.taxNote}</p>}
              </div>
            )}
            {mismatch && supported && snapshot && (
              <label className="mt-4 flex items-start gap-2 rounded-xl bg-cream/70 p-3.5 text-sm">
                <input type="checkbox" className="mt-1 w-auto" checked={confirmedMismatch} onChange={(e) => setConfirmedMismatch(e.target.checked)} />
                <span>Shipping to {flagEmoji(country)} {countryDef(country)?.name} differs from your selected market ({flagEmoji(pref.country)} {countryDef(pref.country)?.name}).
                Totals were recalculated: <strong>{formatMinor(snapshot.totalMinorDisplay, snapshot.displayCurrency)}</strong>
                {snapshot.paymentCurrency !== snapshot.displayCurrency && <> — payable <strong>{formatMinor(snapshot.totalMinorPayment, snapshot.paymentCurrency)}</strong></>}. I confirm this total.</span>
              </label>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-2xl">Payment</h2>
            {methods.length === 0
              ? <p className="mt-3 rounded-xl bg-cream/70 p-3.5 text-sm">No enabled payment method for {countryDef(country)?.name} yet. International methods (Payoneer/nsave) activate only after business eligibility is confirmed — please ask us on WhatsApp.</p>
              : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {methods.map((m) => (
                    <button type="button" key={m.id} onClick={() => setMethod(m.id as PaymentMethod)}
                      className={`flex items-center gap-2 rounded-xl border p-3.5 text-left text-sm font-semibold ${selected?.id === m.id ? 'border-gold bg-cream/60' : 'border-gold/30 bg-white/60'}`}>
                      {ICONS[m.id]} {m.name}
                      <span className="ms-auto text-xs font-normal text-walnut-muted">pay in {m.paymentCurrency}</span>
                    </button>
                  ))}
                </div>
              )}
            {selected && <p className="mt-4 rounded-xl bg-sand/70 p-3.5 text-sm text-walnut-soft">{selected.instructions || settings.paymentInstructions[selected.id as PaymentMethod]}</p>}
            {selected && selected.id !== 'cod' && (
              <div className="mt-4">
                <label htmlFor="ref">Transaction reference / ID (after paying){selected.referenceRequired ? '' : ' (optional)'}</label>
                <input id="ref" value={form.transactionReference} onChange={(e) => set('transactionReference', e.target.value)} />
                <p className="mt-1 text-xs text-walnut-muted">Manual payment: a reference or screenshot alone never marks an order paid — we verify receipt first. Your order stays “Under review” until then{selected.expiryHours ? `; please pay within ${selected.expiryHours} hours` : ''}.</p>
              </div>
            )}
          </section>
        </div>

        <aside className="card h-fit p-5">
          <h2 className="text-2xl">Your order</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {cart.items.map((i) => <li key={i.productId} className="flex justify-between gap-3"><span>{i.name} × {i.qty}</span><span>{formatPkr(i.price * i.qty)}</span></li>)}
          </ul>
          <div className="mt-4"><label htmlFor="coupon">Coupon</label>
            <input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="MADERA10 (sample)" />
          </div>
          {snapshot ? (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Subtotal ({snapshot.displayCurrency})</dt><dd>{formatMinor(snapshot.subtotalMinorDisplay, snapshot.displayCurrency)}</dd></div>
              {snapshot.discountMinorDisplay > 0 && <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>−{formatMinor(snapshot.discountMinorDisplay, snapshot.displayCurrency)}</dd></div>}
              {snapshot.packagingMinorDisplay > 0 && <div className="flex justify-between"><dt>International packaging</dt><dd>{formatMinor(snapshot.packagingMinorDisplay, snapshot.displayCurrency)}</dd></div>}
              <div className="flex justify-between"><dt>Shipping ({snapshot.shippingService})</dt><dd>{snapshot.shippingMinorDisplay === 0 ? 'Free' : formatMinor(snapshot.shippingMinorDisplay, snapshot.displayCurrency)}</dd></div>
              <div className="flex justify-between border-t border-gold/30 pt-3 text-base font-bold"><dt>{tr('total')}</dt><dd>{formatMinor(snapshot.totalMinorDisplay, snapshot.displayCurrency)}</dd></div>
              {snapshot.paymentCurrency !== snapshot.displayCurrency && (
                <div className="rounded-lg bg-cream/70 p-2.5 text-xs">
                  Display currency is {snapshot.displayCurrency}; this payment method settles in <strong>{snapshot.paymentCurrency}</strong> —
                  amount payable: <strong>{formatMinor(snapshot.totalMinorPayment, snapshot.paymentCurrency)}</strong>.
                </div>
              )}
              {snapshot.rateIsSample && <p className="text-xs text-walnut-muted">Exchange/shipping rates marked sample are confirmed by us before dispatch; your confirmed order total will not silently change.</p>}
            </dl>
          ) : <p className="mt-4 text-sm text-walnut-muted">Totals appear once a supported shipping destination and payment method are selected.</p>}
          {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <button disabled={busy || !supported || !selected} className="btn-primary mt-5 w-full disabled:opacity-50">
            {busy ? 'Placing order…' : snapshot ? `${tr('placeOrder')} · ${formatMinor(snapshot.totalMinorPayment, snapshot.paymentCurrency)}` : tr('placeOrder')}
          </button>
        </aside>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return <Suspense><CheckoutForm /></Suspense>;
}
