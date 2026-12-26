'use client';
import Image from 'next/image';
import Link from 'next/link';
import { MessageCircle, Minus, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { localSettings, useCart } from '@/lib/local-store';
import { computeTotals } from '@/lib/pricing';
import { useMarket } from '@/components/MarketProvider';
import MarketSelector from '@/components/MarketSelector';
import { flagEmoji, countryDef, shippingOptions, pkrMajorToMinor } from '@/lib/markets';
import { whatsappLink } from '@/lib/supabase';
import type { StoreSettings } from '@/lib/types';
import { DEFAULT_SETTINGS } from '@/lib/types';

export default function CartPage() {
  const cart = useCart();
  const { formatPkr, pref, config, canShipTo } = useMarket();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [coupon, setCoupon] = useState('');
  useEffect(() => { setSettings(localSettings.get()); }, []);
  const baseTotals = computeTotals(cart.items.map((i) => ({ unitPrice: i.price, qty: i.qty })),
    { couponCode: coupon, shippingFlat: settings.shippingFlat, freeShippingThreshold: settings.freeShippingThreshold });
  const shipOpts = shippingOptions(config, pref.country, config.defaultPackedWeightGrams * cart.count, pkrMajorToMinor(baseTotals.subtotal - baseTotals.discount));
  const shipMinorPkr = shipOpts[0]?.minorPkr;
  const totals = shipMinorPkr === undefined ? baseTotals
    : { ...baseTotals, shipping: shipMinorPkr / 100, total: baseTotals.subtotal - baseTotals.discount + shipMinorPkr / 100 };

  if (cart.items.length === 0) return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-4xl">Your cart is empty</h1>
      <p className="mt-3 text-walnut-muted">Beautiful wood is waiting. Browse the collection and add a piece you love.</p>
      <Link href="/shop" className="btn-primary mt-6">Shop the collection</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-4xl">Your cart</h1><MarketSelector /></div>
      <p className="mt-2 text-sm text-walnut-muted">Shipping to {flagEmoji(pref.country)} {countryDef(pref.country)?.name} · prices in {pref.currency}{canShipTo(pref.country) ? '' : ' · shipping quote required for this country'}</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr,360px]">
        <div className="space-y-4">
          {cart.items.map((i) => (
            <div key={i.productId} className="card flex gap-4 p-4">
              <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-sand">
                <Image src={i.image} alt={i.name} fill className="object-cover" sizes="112px" />
              </div>
              <div className="flex-1">
                <Link href={`/product/${i.slug}`} className="font-display text-lg hover:text-gold-dark">{i.name}</Link>
                <p className="text-sm text-walnut-muted">{formatPkr(i.price)} each{i.availability === 'one_of_a_kind' ? ' · One of a kind (qty 1)' : i.availability === 'made_to_order' ? ' · Made to order' : ''}</p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex items-center rounded-full border border-gold/50">
                    <button aria-label="Decrease" className="p-2" onClick={() => cart.setQty(i.productId, i.qty - 1)}><Minus size={14} /></button>
                    <span className="w-7 text-center text-sm font-semibold">{i.qty}</span>
                    <button aria-label="Increase" className="p-2" onClick={() => cart.setQty(i.productId, i.qty + 1)}><Plus size={14} /></button>
                  </div>
                  <button onClick={() => cart.remove(i.productId)} className="inline-flex items-center gap-1 text-sm text-walnut-muted hover:text-red-700"><Trash2 size={14} /> Remove</button>
                </div>
              </div>
              <p className="font-semibold">{formatPkr(i.price * i.qty)}</p>
            </div>
          ))}
        </div>
        <aside className="card h-fit p-5">
          <h2 className="text-2xl">Summary</h2>
          <div className="mt-3">
            <label htmlFor="coupon">Coupon code</label>
            <input id="coupon" placeholder="Try MADERA10 (sample)" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
            {coupon && <p className="mt-1 text-xs">{totals.couponApplied ? <span className="text-green-700">Coupon applied ✓</span> : <span className="text-walnut-muted">Coupon not applied (invalid or below minimum spend).</span>}</p>}
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPkr(totals.subtotal)}</dd></div>
            {totals.discount > 0 && <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>−{formatPkr(totals.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping estimate</dt><dd>{totals.shipping === 0 ? 'Free' : formatPkr(totals.shipping)}</dd></div>
            <p className="text-xs text-walnut-muted">Shipping estimate for {countryDef(pref.country)?.name}; final shipping, currency and total are confirmed at checkout before you place the order.</p>
            <div className="flex justify-between border-t border-gold/30 pt-3 text-base font-bold"><dt>Total</dt><dd>{formatPkr(totals.total)}</dd></div>
          </dl>
          <Link href={`/checkout${coupon ? `?coupon=${encodeURIComponent(coupon)}` : ''}`} className="btn-primary mt-5 w-full">Checkout (guest or account)</Link>
          <a target="_blank" rel="noreferrer" className="btn-outline mt-3 w-full"
            href={whatsappLink(`Assalam-o-Alaikum Madera Handicrafts, I want to order:\n${cart.items.map((i) => `• ${i.name} × ${i.qty}`).join('\n')}\nTotal approx ${formatPkr(totals.total)}`)}>
            <MessageCircle size={16} /> Order via WhatsApp instead
          </a>
        </aside>
      </div>
    </div>
  );
}
