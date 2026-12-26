'use client';
import { BarChart3 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { adminIsDemo, loadAdminOrders } from '@/lib/admin-data';
import { loadAdminMarketConfig } from '@/lib/market-admin-data';
import { DEFAULT_MARKET_CONFIG, flagEmoji, formatMinor, marketAnalytics, type MarketConfig } from '@/lib/markets';
import type { Order } from '@/lib/types';

function Table({ title, rows, reporting }: { title: string; rows: ReturnType<typeof marketAnalytics>['byCountry']; reporting: MarketConfig['reportingCurrency'] }) {
  return (
    <section className="card overflow-x-auto p-5">
      <h3 className="text-xl">{title}</h3>
      {rows.length === 0 ? <p className="mt-2 text-sm text-walnut-muted">No orders yet.</p> : (
        <table className="mt-3 w-full min-w-[520px] text-left text-sm">
          <thead><tr className="border-b border-gold/30 text-walnut-muted">
            <th className="p-2">Group</th><th className="p-2">Orders</th><th className="p-2">Delivered</th>
            <th className="p-2">Conversion</th><th className="p-2">Paid revenue ({reporting}, converted)</th><th className="p-2">Original currencies</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.key} className="border-b border-gold/15">
              <td className="p-2 font-semibold">{/^[A-Z]{2}$/.test(r.key) ? `${flagEmoji(r.key)} ` : ''}{r.key}</td>
              <td className="p-2">{r.orders}</td><td className="p-2">{r.completed}</td>
              <td className="p-2">{Math.round(r.conversionRate * 100)}%</td>
              <td className="p-2">{formatMinor(r.revenueMinorReporting, reporting)}</td>
              <td className="p-2 text-xs text-walnut-muted">{Object.entries(r.currencies).map(([c, v]) => formatMinor(v, c as never)).join(' · ') || '—'}</td>
            </tr>))}</tbody>
        </table>
      )}
    </section>
  );
}

export default function AdminAnalytics() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [config, setConfig] = useState<MarketConfig>(DEFAULT_MARKET_CONFIG);
  useEffect(() => {
    loadAdminOrders().then(setOrders);
    loadAdminMarketConfig().then((d) => setConfig(d.config));
  }, []);
  const data = useMemo(() => marketAnalytics(orders.map((o) => ({
    snapshot: o.snapshot, totalPkrMajor: o.total, status: o.status, paymentStatus: o.paymentStatus,
    utm: o.utm, items: o.items,
  })), config), [orders, config]);
  return (
    <div className="space-y-5">
      <h2 className="flex items-center gap-2 text-2xl"><BarChart3 size={22} className="text-gold-dark" /> Market analytics
        {adminIsDemo && <span className="text-xs font-bold text-gold-dark">DEMO ORDERS</span>}</h2>
      <p className="text-sm text-walnut-muted">Aggregate only — no IPs or personal data. Revenue is converted to {data.reportingCurrency} with the configured reporting rate;
        original transaction currencies are preserved alongside and never added together raw.</p>
      <Table title="By country" rows={data.byCountry} reporting={data.reportingCurrency} />
      <Table title="By market" rows={data.byMarket} reporting={data.reportingCurrency} />
      <Table title="By payment currency" rows={data.byCurrency} reporting={data.reportingCurrency} />
      <Table title="By traffic source" rows={data.bySource} reporting={data.reportingCurrency} />
      <Table title="By TikTok / UTM campaign" rows={data.byCampaign} reporting={data.reportingCurrency} />
      <section className="card p-5">
        <h3 className="text-xl">Units by product</h3>
        {data.byProduct.length === 0 ? <p className="mt-2 text-sm text-walnut-muted">No orders yet.</p>
          : <ul className="mt-2 space-y-1 text-sm">{data.byProduct.map((p) => <li key={p.key} className="flex justify-between"><span>{p.key}</span><strong>{p.units}</strong></li>)}</ul>}
      </section>
    </div>
  );
}
