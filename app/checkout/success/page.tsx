'use client';
import Link from 'next/link';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatPKR } from '@/lib/pricing';
import { flagEmoji, formatMinor } from '@/lib/markets';
import { whatsappLink } from '@/lib/supabase';
import type { Order } from '@/lib/types';
import { ScreenshotUpload } from '@/components/Phase2Widgets';

const METHOD_LABEL: Record<string, string> = { easypaisa: 'Easypaisa', sadapay: 'SadaPay', bank_transfer: 'Bank transfer', cod: 'Cash on Delivery', payoneer: 'Payoneer', nsave: 'nsave' };

export default function SuccessPage() {
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    try { const raw = sessionStorage.getItem('madera_last_order'); if (raw) setOrder(JSON.parse(raw)); } catch { /* ignore */ }
  }, []);
  if (!order) return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-4xl">Thank you</h1>
      <p className="mt-3 text-walnut-muted">If you just placed an order, its details were shown here. You can track it any time with your order number and phone.</p>
      <Link href="/track" className="btn-primary mt-6">Track an order</Link>
    </div>
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 text-center">
      <CheckCircle2 size={52} className="mx-auto text-gold-dark" />
      <h1 className="mt-4 text-4xl">Order placed — shukriya, {order.customerName.split(' ')[0]}!</h1>
      <p className="mt-3 text-walnut-muted">Your order number is</p>
      <p className="font-display text-4xl font-bold tracking-wide">{order.orderNumber}</p>
      {order.demo && <p className="mx-auto mt-3 max-w-md rounded-xl bg-cream p-3 text-sm">Demo mode: this is a sample order stored only in this browser — no real order was sent.</p>}
      <div className="card mx-auto mt-6 max-w-md p-5 text-left text-sm">
        <ul className="space-y-1.5">{order.items.map((i) => <li key={i.productId} className="flex justify-between"><span>{i.name} × {i.qty}</span><span>{formatPKR(i.lineTotal)}</span></li>)}</ul>
        <dl className="mt-3 space-y-1.5 border-t border-gold/30 pt-3">
          <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shipping === 0 ? 'Free' : formatPKR(order.shipping)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-green-700"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>−{formatPKR(order.discount)}</dd></div>}
          <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatPKR(order.total)}</dd></div>
          <div className="flex justify-between"><dt>Payment</dt><dd>{METHOD_LABEL[order.paymentMethod]} · {order.paymentStatus}</dd></div>
          <div className="flex justify-between"><dt>Status</dt><dd>{order.status}</dd></div>
          {order.snapshot && <>
            <div className="flex justify-between"><dt>Ship to</dt><dd>{flagEmoji(order.snapshot.shippingCountry)} {order.snapshot.shippingCountry} · {order.snapshot.shippingService}</dd></div>
            <div className="flex justify-between"><dt>Payable</dt><dd>{formatMinor(order.snapshot.totalMinorPayment, order.snapshot.paymentCurrency)}</dd></div>
            {order.snapshot.customsNote && <p className="pt-1 text-xs text-walnut-muted">{order.snapshot.customsNote}</p>}
          </>}
        </dl>
      </div>
      <p className="mx-auto mt-5 max-w-md text-sm text-walnut-muted">
        {order.paymentMethod === 'cod'
          ? 'Please keep the total ready in cash at delivery. We will confirm your order on WhatsApp/phone.'
          : order.paymentStatus === 'Under review'
            ? 'We received your transaction reference and will verify it manually, then confirm your order.'
            : 'Please complete your payment using the instructions at checkout, then share the transaction reference on WhatsApp so we can verify it.'}
      </p>
      {order.paymentMethod !== 'cod' && !order.demo && <ScreenshotUpload orderNumber={order.orderNumber} phone={order.phone} />}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a target="_blank" rel="noreferrer" className="btn-gold" href={whatsappLink(`Assalam-o-Alaikum Madera Handicrafts, I just placed order ${order.orderNumber} (${formatPKR(order.total)}).`)}>
          <MessageCircle size={16} /> Confirm on WhatsApp
        </a>
        <Link href="/track" className="btn-outline">Track this order</Link>
        <Link href="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </div>
  );
}
