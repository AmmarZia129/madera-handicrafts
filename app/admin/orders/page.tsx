'use client';
import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminIsDemo, loadAdminOrders, updateAdminOrder } from '@/lib/admin-data';
import { canTransitionOrder, canTransitionPayment, nextOrderStatus, PAYMENT_STATUSES } from '@/lib/order-status';
import { formatPKR } from '@/lib/pricing';
import type { Order, OrderStatus, PaymentStatus } from '@/lib/types';

const METHOD_LABEL: Record<string, string> = { easypaisa: 'Easypaisa', sadapay: 'SadaPay', bank_transfer: 'Bank transfer', cod: 'Cash on Delivery' };

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('');
  useEffect(() => { loadAdminOrders().then(setOrders); }, []);

  async function patch(order: Order, p: Partial<Order>) {
    try {
      const emailMsg = await updateAdminOrder(order, p);
      setOrders((list) => list.map((o) => o.orderNumber === order.orderNumber ? { ...o, ...p } : o));
      setMessage(`${order.orderNumber} updated. ${emailMsg}`);
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Update failed.'); }
  }

  const visible = orders.filter((o) => filter === 'all' || o.status === filter || o.paymentStatus === filter);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Order book{adminIsDemo && <span className="ml-2 align-middle font-sans text-xs font-bold text-gold-dark">DEMO ORDERS FROM THIS BROWSER</span>}</h2>
        <select aria-label="Filter orders" className="w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All orders</option>
          {['Placed', 'Confirmed', 'In production', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Pending', 'Under review', 'Paid', 'Refunded'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <p className="mt-2 text-sm text-walnut-muted">Flow: Placed → Confirmed → In production → Packed → Shipped → Delivered. Payment: Pending → Under review → Paid → Refunded. A submitted transaction reference never marks an order Paid by itself — verify it, then set Paid here.</p>
      {message && <p className="mt-3 rounded-xl bg-sand p-3 text-sm">{message}</p>}
      {visible.length === 0
        ? <p className="card mt-5 p-8 text-center text-walnut-muted">No orders{filter !== 'all' ? ' with that status' : ' yet'}{adminIsDemo ? ' — place a demo order from the storefront to see it here' : ''}.</p>
        : (
          <div className="mt-5 space-y-4">
            {visible.map((o) => {
              const next = nextOrderStatus(o.status);
              return (
                <article key={o.orderNumber} className="card p-5">
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="text-xl">{o.orderNumber} <span className="font-sans text-sm font-normal text-walnut-muted">· {new Date(o.createdAt).toLocaleString('en-PK')}</span></h3>
                    <p className="font-semibold">{formatPKR(o.total)}</p>
                  </div>
                  <p className="mt-1 text-sm text-walnut-muted">{o.customerName} · {o.phone} · {o.address}, {o.city}{o.notes ? ` · Note: ${o.notes}` : ''}</p>
                  <ul className="mt-2 text-sm">{o.items.map((i, idx) => <li key={idx}>{i.name} × {i.qty} — {formatPKR(i.lineTotal)}</li>)}</ul>
                  <p className="mt-2 text-sm">
                    Payment: <strong>{METHOD_LABEL[o.paymentMethod]}</strong> · <strong>{o.paymentStatus}</strong>
                    {o.transactionReference && <> · Reference: <code className="rounded bg-sand px-1.5 py-0.5">{o.transactionReference}</code></>}
                    {!adminIsDemo && <button className="ml-2 font-semibold text-gold-dark underline" onClick={async()=>{const r=await fetch(`/api/payment-screenshot?orderId=${o.id}`);const d=await r.json();if(d.url)window.open(d.url,'_blank');else setMessage(d.error||'No screenshot.');}}>View payment screenshot</button>}
                    {o.couponCode && <> · Coupon {o.couponCode} (−{formatPKR(o.discount)})</>}
                    {o.utm?.utm_source && <> · Source: {o.utm.utm_source}{o.utm.utm_campaign ? ` / ${o.utm.utm_campaign}` : ''}</>}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold">{o.status}</span>
                    {next && canTransitionOrder(o.status, next as OrderStatus) && (
                      <button className="btn-gold !px-4 !py-2 text-xs" onClick={() => patch(o, { status: next as OrderStatus })}>
                        Move to {next} <ArrowRight size={13} />
                      </button>
                    )}
                    {canTransitionOrder(o.status, 'Cancelled') && (
                      <button className="btn-outline !px-4 !py-2 text-xs" onClick={() => confirm(`Cancel ${o.orderNumber}?`) && patch(o, { status: 'Cancelled' })}>Cancel order</button>
                    )}
                    <label className="!mb-0 flex items-center gap-2 text-xs normal-case tracking-normal">
                      Payment status
                      <select className="w-auto !py-1.5 text-xs" value={o.paymentStatus}
                        onChange={(e) => {
                          const to = e.target.value as PaymentStatus;
                          if (canTransitionPayment(o.paymentStatus, to)) patch(o, { paymentStatus: to });
                          else setMessage(`Payment cannot move from ${o.paymentStatus} to ${to}.`);
                        }}>
                        {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </label>
                  </div>
                </article>
              );
            })}
          </div>
        )}
    </div>
  );
}
