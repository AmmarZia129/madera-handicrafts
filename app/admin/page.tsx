'use client';
import Link from 'next/link';
import { AlertTriangle, Banknote, ClipboardList, Package, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminIsDemo, loadAdminOrders, loadAdminProducts } from '@/lib/admin-data';
import { formatPKR } from '@/lib/pricing';
import type { Order, Product } from '@/lib/types';

// Stats are computed from the actual orders/products present — never invented.
// In demo mode that means orders placed in this browser (often zero at first).
export default function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all([loadAdminOrders(), loadAdminProducts()]).then(([o, p]) => { setOrders(o); setProducts(p); setLoaded(true); });
  }, []);

  const paidRevenue = orders.filter((o) => o.paymentStatus === 'Paid').reduce((s, o) => s + o.total, 0);
  const orderValue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
  const awaitingPayment = orders.filter((o) => o.paymentStatus === 'Pending' || o.paymentStatus === 'Under review').length;
  const lowStock = products.filter((p) => p.availability !== 'made_to_order' && p.stock <= 3);
  const byStatus = orders.reduce<Record<string, number>>((acc, o) => { acc[o.status] = (acc[o.status] || 0) + 1; return acc; }, {});

  const cards = [
    { label: 'Orders', value: String(orders.length), icon: <ClipboardList size={20} />, note: adminIsDemo ? 'Demo orders in this browser' : 'All orders' },
    { label: 'Paid revenue', value: formatPKR(paidRevenue), icon: <Banknote size={20} />, note: 'Only manually verified Paid orders' },
    { label: 'Order value', value: formatPKR(orderValue), icon: <TrendingUp size={20} />, note: 'Excluding cancelled orders' },
    { label: 'Awaiting payment check', value: String(awaitingPayment), icon: <AlertTriangle size={20} />, note: 'Pending + Under review' },
    { label: 'Products', value: String(products.length), icon: <Package size={20} />, note: `${products.filter((p) => p.published).length} published` },
  ];

  return (
    <div>
      {!loaded ? <p className="text-walnut-muted">Loading…</p> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {cards.map((c) => (
              <div key={c.label} className="card p-5">
                <span className="text-gold-dark">{c.icon}</span>
                <p className="mt-2 font-display text-2xl">{c.value}</p>
                <p className="text-sm font-semibold">{c.label}</p>
                <p className="text-xs text-walnut-muted">{c.note}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="text-2xl">Orders by status</h2>
              {orders.length === 0
                ? <p className="mt-3 text-sm text-walnut-muted">No orders yet{adminIsDemo ? ' — place a demo order from the storefront and it will appear here with real computed stats' : ''}.</p>
                : <ul className="mt-3 space-y-2 text-sm">{Object.entries(byStatus).map(([s, n]) => <li key={s} className="flex justify-between"><span>{s}</span><strong>{n}</strong></li>)}</ul>}
              <Link href="/admin/orders" className="mt-4 inline-block text-sm font-semibold text-gold-dark">Open order book →</Link>
            </section>
            <section className="card p-5">
              <h2 className="text-2xl">Low stock (≤ 3)</h2>
              {lowStock.length === 0
                ? <p className="mt-3 text-sm text-walnut-muted">Nothing is running low.</p>
                : <ul className="mt-3 space-y-2 text-sm">{lowStock.map((p) => <li key={p.id} className="flex justify-between"><span>{p.name}</span><strong className={p.stock === 0 ? 'text-red-700' : 'text-gold-dark'}>{p.stock} left</strong></li>)}</ul>}
              <Link href="/admin/products" className="mt-4 inline-block text-sm font-semibold text-gold-dark">Manage inventory →</Link>
            </section>
          </div>

          <section className="card mt-6 p-5">
            <h2 className="text-2xl">Recent orders</h2>
            {orders.length === 0
              ? <p className="mt-3 text-sm text-walnut-muted">No orders to show yet.</p>
              : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b border-gold/30 text-walnut-muted"><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Status</th><th className="py-2">Payment</th></tr></thead>
                    <tbody>{orders.slice(0, 8).map((o) => (
                      <tr key={o.orderNumber} className="border-b border-gold/15">
                        <td className="py-2 pr-3 font-semibold">{o.orderNumber}</td><td className="py-2 pr-3">{o.customerName}</td>
                        <td className="py-2 pr-3">{formatPKR(o.total)}</td><td className="py-2 pr-3">{o.status}</td><td className="py-2">{o.paymentStatus}</td>
                      </tr>))}
                    </tbody>
                  </table>
                </div>
              )}
          </section>
        </>
      )}
    </div>
  );
}
