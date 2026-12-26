'use client';
import { Check, PackageSearch } from 'lucide-react';
import { useState } from 'react';
import { demoOrders } from '@/lib/local-store';
import { ORDER_FLOW } from '@/lib/order-status';
import { formatPKR } from '@/lib/pricing';

interface Tracked { orderNumber: string; status: string; paymentStatus: string; total: number; items: { name: string; qty: number; lineTotal: number }[]; demo?: boolean }

export default function TrackPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState<Tracked | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setResult(null);
    try {
      const res = await fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderNumber, phone }) });
      const data = await res.json();
      if (data.demo) {
        const found = demoOrders.list().find((o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase()
          && o.phone.replace(/\D/g, '').slice(-10) === phone.replace(/\D/g, '').slice(-10));
        if (!found) throw new Error('No demo order found with that number and phone in this browser. Place a demo order first, or check the details.');
        setResult({ orderNumber: found.orderNumber, status: found.status, paymentStatus: found.paymentStatus, total: found.total, items: found.items, demo: true });
      } else if (!res.ok) throw new Error(data.error || 'Could not find that order.');
      else {
        const o = data.order;
        setResult({ orderNumber: o.order_number, status: o.status, paymentStatus: o.payment_status, total: Number(o.total),
          items: (o.order_items || []).map((i: { product_name: string; qty: number; line_total: number }) => ({ name: i.product_name, qty: i.qty, lineTotal: Number(i.line_total) })) });
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.'); }
    setBusy(false);
  }

  const stepIndex = result ? ORDER_FLOW.indexOf(result.status as typeof ORDER_FLOW[number]) : -1;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-4xl">Track your order</h1>
      <p className="mt-2 text-walnut-muted">Enter your order number (like MD-12345) and the phone number you ordered with.</p>
      <form onSubmit={submit} className="card mt-6 grid gap-4 p-5 sm:grid-cols-[1fr,1fr,auto] sm:items-end">
        <div><label htmlFor="num">Order number</label><input id="num" required placeholder="MD-12345" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} /></div>
        <div><label htmlFor="phone">Phone number</label><input id="phone" required placeholder="03xx xxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <button disabled={busy} className="btn-primary"><PackageSearch size={16} /> {busy ? 'Searching…' : 'Track'}</button>
      </form>
      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {result && (
        <div className="card mt-6 p-6">
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="text-2xl">{result.orderNumber}{result.demo && <span className="ml-2 align-middle font-sans text-xs font-bold text-gold-dark">DEMO ORDER</span>}</h2>
            <p className="text-sm">Payment: <strong>{result.paymentStatus}</strong> · Total: <strong>{formatPKR(result.total)}</strong></p>
          </div>
          {result.status === 'Cancelled'
            ? <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">This order was cancelled. Please contact us on WhatsApp if that is unexpected.</p>
            : (
              <ol className="mt-6 flex flex-col gap-0 sm:flex-row sm:items-start">
                {ORDER_FLOW.map((step, i) => (
                  <li key={step} className="flex flex-1 items-start gap-3 pb-4 sm:flex-col sm:items-center sm:pb-0 sm:text-center">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${i <= stepIndex ? 'border-gold bg-gold text-white' : 'border-gold/40 text-walnut-muted'}`}>
                      {i < stepIndex ? <Check size={14} /> : i + 1}
                    </span>
                    <span className={`text-sm ${i === stepIndex ? 'font-bold text-gold-dark' : 'text-walnut-muted'}`}>{step}</span>
                  </li>
                ))}
              </ol>
            )}
          <ul className="mt-4 space-y-1.5 border-t border-gold/30 pt-4 text-sm">
            {result.items.map((i, idx) => <li key={idx} className="flex justify-between"><span>{i.name} × {i.qty}</span><span>{formatPKR(i.lineTotal)}</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
