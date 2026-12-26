'use client';
import { Music2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { adminIsDemo, loadAdminOrders } from '@/lib/admin-data';
import { formatPKR } from '@/lib/pricing';
import type { Order } from '@/lib/types';

// Campaign attribution: UTM parameters (and TikTok's ttclid) are captured on
// landing, stored in the browser, and attached to the order at checkout.
export default function AdminCampaigns() {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { loadAdminOrders().then(setOrders); }, []);

  const groups = useMemo(() => {
    const map = new Map<string, { source: string; campaign: string; orders: number; paid: number; value: number }>();
    for (const o of orders) {
      const source = o.utm?.utm_source || (o.utm?.ttclid ? 'tiktok' : 'direct / unknown');
      const campaign = o.utm?.utm_campaign || '—';
      const key = `${source}|${campaign}`;
      const g = map.get(key) || { source, campaign, orders: 0, paid: 0, value: 0 };
      g.orders += 1;
      if (o.paymentStatus === 'Paid') g.paid += o.total;
      if (o.status !== 'Cancelled') g.value += o.total;
      map.set(key, g);
    }
    return [...map.values()].sort((a, b) => b.orders - a.orders);
  }, [orders]);

  const tiktok = groups.filter((g) => g.source.toLowerCase().includes('tiktok'));
  const tiktokOrders = tiktok.reduce((s, g) => s + g.orders, 0);

  return (
    <div>
      <h2 className="text-2xl">Campaigns &amp; TikTok attribution{adminIsDemo && <span className="ml-2 align-middle font-sans text-xs font-bold text-gold-dark">DEMO ORDERS</span>}</h2>
      <div className="card mt-4 p-5 text-sm">
        <p className="flex items-center gap-2 font-semibold"><Music2 size={16} className="text-gold-dark" /> How to tag your TikTok links</p>
        <p className="mt-2 text-walnut-muted">Put a tagged link in your TikTok bio / video description, for example:</p>
        <code className="mt-2 block overflow-x-auto rounded-lg bg-sand p-3 text-xs">https://your-store.example/shop?utm_source=tiktok&amp;utm_medium=video&amp;utm_campaign=serving-board-launch</code>
        <p className="mt-2 text-walnut-muted">When a visitor from that link places an order, the source and campaign are stored on the order and counted below. TikTok click IDs (ttclid) are captured too. Stats come only from real orders present — nothing is estimated.</p>
      </div>
      <p className="mt-5 text-sm">TikTok-attributed orders: <strong>{tiktokOrders}</strong> of <strong>{orders.length}</strong> total.</p>
      {groups.length === 0
        ? <p className="card mt-4 p-8 text-center text-walnut-muted">No orders yet, so no campaign data. Orders will appear here grouped by source/campaign.</p>
        : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="border-b border-gold/30 text-walnut-muted"><th className="p-3">Source</th><th className="p-3">Campaign</th><th className="p-3">Orders</th><th className="p-3">Order value</th><th className="p-3">Paid revenue</th></tr></thead>
              <tbody>{groups.map((g) => (
                <tr key={g.source + g.campaign} className="border-b border-gold/15">
                  <td className="p-3 font-semibold">{g.source}</td><td className="p-3">{g.campaign}</td>
                  <td className="p-3">{g.orders}</td><td className="p-3">{formatPKR(g.value)}</td><td className="p-3">{formatPKR(g.paid)}</td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}
