'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Banknote, Building2, Smartphone, Wallet } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { demoOrders, getBrowserSupabaseSafe, localSettings, storedUtm, useCart } from '@/lib/checkout-helpers';
import { computeTotals, formatPKR } from '@/lib/pricing';
import { isSupabaseConfigured } from '@/lib/supabase';
import { DEFAULT_SETTINGS, type PaymentMethod, type StoreSettings } from '@/lib/types';

const METHODS: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { id: 'easypaisa', label: 'Easypaisa', icon: <Smartphone size={18} /> },
  { id: 'sadapay', label: 'SadaPay', icon: <Wallet size={18} /> },
  { id: 'bank_transfer', label: 'Bank transfer', icon: <Building2 size={18} /> },
  { id: 'cod', label: 'Cash on Delivery', icon: <Banknote size={18} /> },
];

function CheckoutForm() {
  const cart = useCart();
  const router = useRouter();
  const params = useSearchParams();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [method, setMethod] = useState<PaymentMethod>('cod');
  const [coupon, setCoupon] = useState(params.get('coupon') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ customerName: '', phone: '', email: '', address: '', city: '', notes: '', transactionReference: '' });
  useEffect(() => { setSettings(localSettings.get()); }, []);

  const totals = computeTotals(cart.items.map((i) => ({ unitPrice: i.price, qty: i.qty })),
    { couponCode: coupon, shippingFlat: settings.shippingFlat, freeShippingThreshold: settings.freeShippingThreshold });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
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
          ...form, paymentMethod: method, couponCode: coupon || null, userId,
          items: cart.items.map((i) => ({ productId: i.productId, qty: i.qty })),
          utm: storedUtm(),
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
      <h1 className="text-4xl">Checkout</h1>
      <p className="mt-2 text-walnut-muted">Guest checkout — no account needed. <Link href="/account" className="font-semibold text-gold-dark">Sign in</Link> if you have one, to link this order to your account.</p>
      <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr,360px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-2xl">Delivery details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="name">Full name *</label><input id="name" required value={form.customerName} onChange={(e) => set('customerName', e.target.value)} /></div>
              <div><label htmlFor="phone">Phone / WhatsApp *</label><input id="phone" required placeholder="03xx xxxxxxx" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></div>
              <div><label htmlFor="email">Email (optional)</label><input id="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
              <div><label htmlFor="city">City *</label><input id="city" required value={form.city} onChange={(e) => set('city', e.target.value)} /></div>
              <div className="sm:col-span-2"><label htmlFor="address">Full address *</label><textarea id="address" required rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} /></div>
              <div className="sm:col-span-2"><label htmlFor="notes">Order notes (optional)</label><textarea id="notes" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Gift wrap, preferred delivery time…" /></div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-2xl">Payment</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {METHODS.map((m) => (
                <button type="button" key={m.id} onClick={() => setMethod(m.id)}
                  className={`flex items-center gap-2 rounded-xl border p-3.5 text-left text-sm font-semibold ${method === m.id ? 'border-gold bg-cream/60' : 'border-gold/30 bg-white/60'}`}>
                  {m.icon} {m.label}
                </button>
              ))}
            </div>
            <p className="mt-4 rounded-xl bg-sand/70 p-3.5 text-sm text-walnut-soft">{settings.paymentInstructions[method]}</p>
            {method !== 'cod' && (
              <div className="mt-4">
                <label htmlFor="ref">Transaction reference / ID (after paying)</label>
                <input id="ref" value={form.transactionReference} onChange={(e) => set('transactionReference', e.target.value)} placeholder="e.g. Easypaisa TID 123456789" />
                <p className="mt-1 text-xs text-walnut-muted">We verify every payment manually — your order shows “Under review” until we confirm it. You can also place the order first and share the reference on WhatsApp.</p>
              </div>
            )}
          </section>
        </div>

        <aside className="card h-fit p-5">
          <h2 className="text-2xl">Your order</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {cart.items.map((i) => <li key={i.productId} className="flex justify-between gap-3"><span>{i.name} × {i.qty}</span><span>{formatPKR(i.price * i.qty)}</span></li>)}
          </ul>
          <div className="mt-4"><label htmlFor="coupon">Coupon</label>
            <input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="MADERA10 (sample)" />
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPKR(totals.subtotal)}</dd></div>
            {totals.discount > 0 && <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>−{formatPKR(totals.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{totals.shipping === 0 ? 'Free' : formatPKR(totals.shipping)}</dd></div>
            <div className="flex justify-between border-t border-gold/30 pt-3 text-base font-bold"><dt>Total</dt><dd>{formatPKR(totals.total)}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-walnut-muted">Totals are recalculated on our server from current product prices when you place the order.</p>
          {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <button disabled={busy} className="btn-primary mt-5 w-full">{busy ? 'Placing order…' : `Place order · ${formatPKR(totals.total)}`}</button>
        </aside>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return <Suspense><CheckoutForm /></Suspense>;
}
