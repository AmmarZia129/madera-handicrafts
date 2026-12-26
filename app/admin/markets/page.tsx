'use client';
import { Globe, Plus, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { loadAdminMarketConfig, marketsDemo, saveAdminMarketConfig } from '@/lib/market-admin-data';
import { COUNTRIES, CURRENCIES, flagEmoji, type MarketConfig } from '@/lib/markets';

export default function AdminMarkets() {
  const [config, setConfig] = useState<MarketConfig | null>(null);
  const [source, setSource] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadAdminMarketConfig().then((d) => { setConfig(d.config); setSource(d.source); }); }, []);
  if (!config) return <p className="text-walnut-muted">Loading markets…</p>;
  const patch = (fn: (c: MarketConfig) => MarketConfig) => setConfig((c) => (c ? fn(JSON.parse(JSON.stringify(c))) : c));

  async function save() {
    if (!config) return; setBusy(true); setMsg('');
    try { setMsg(await saveAdminMarketConfig(config)); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Could not save.'); }
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-2xl"><Globe size={22} className="text-gold-dark" /> Markets
          {marketsDemo && <span className="text-xs font-bold text-gold-dark">DEMO — LOCAL ONLY</span>}</h2>
        <button disabled={busy} onClick={save} className="btn-primary"><Save size={16} /> {busy ? 'Saving…' : 'Save configuration'}</button>
      </div>
      <p className="text-sm text-walnut-muted">Config source: <strong>{source}</strong>. Activate markets, edit rates/shipping/payments here — no redeploy needed.
        Rates and shipping marked <strong>sample</strong> are not live production data until you confirm and untick sample.</p>
      {msg && <p className="rounded-xl bg-cream p-3 text-sm">{msg}</p>}

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xl">Markets</h3>
          <button className="btn-outline" onClick={() => patch((c) => { c.markets.push({ id: `market-${Date.now()}`, name: 'New market', countries: [], active: false, defaultCurrency: 'USD', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 0, discountBps: 0 }); return c; })}>
            <Plus size={14} /> Add market</button>
        </div>
        <div className="mt-4 space-y-4">
          {config.markets.map((m, i) => (
            <div key={m.id} className="rounded-xl border border-gold/25 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <input aria-label="Market name" className="max-w-[220px] font-semibold" value={m.name}
                  onChange={(e) => patch((c) => { c.markets[i].name = e.target.value; return c; })} />
                <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="w-auto" checked={m.active}
                  onChange={(e) => patch((c) => { c.markets[i].active = e.target.checked; return c; })} /> Active</label>
                {m.isDefault && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-white">DEFAULT</span>}
                <select aria-label="Default currency" className="w-auto" value={m.defaultCurrency}
                  onChange={(e) => patch((c) => { c.markets[i].defaultCurrency = e.target.value as typeof m.defaultCurrency; return c; })}>
                  {CURRENCIES.map((cur) => <option key={cur.code} value={cur.code}>{cur.code}</option>)}
                </select>
                <select aria-label="Language" className="w-auto" value={m.language}
                  onChange={(e) => patch((c) => { c.markets[i].language = e.target.value as 'en' | 'ur'; return c; })}>
                  <option value="en">English</option><option value="ur">Urdu (RTL)</option>
                </select>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {COUNTRIES.map((ct) => {
                  const on = m.countries.includes(ct.code);
                  return (
                    <button key={ct.code} type="button" title={ct.name}
                      onClick={() => patch((c) => { c.markets[i].countries = on ? c.markets[i].countries.filter((x) => x !== ct.code) : [...c.markets[i].countries, ct.code]; return c; })}
                      className={`rounded-full border px-2 py-1 text-xs ${on ? 'border-gold bg-cream font-semibold' : 'border-gold/25 text-walnut-muted'}`}>
                      {flagEmoji(ct.code)} {ct.code}</button>
                  );
                })}
              </div>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <label>Price adjustment %<input type="number" step="0.1" value={m.priceAdjustmentBps / 100}
                  onChange={(e) => patch((c) => { c.markets[i].priceAdjustmentBps = Math.round(Number(e.target.value) * 100); return c; })} /></label>
                <label>Packaging/handling (Rs)<input type="number" value={m.packagingMinorPkr / 100}
                  onChange={(e) => patch((c) => { c.markets[i].packagingMinorPkr = Math.round(Number(e.target.value) * 100); return c; })} /></label>
                <label>Market discount %<input type="number" step="0.1" value={m.discountBps / 100}
                  onChange={(e) => patch((c) => { c.markets[i].discountBps = Math.round(Number(e.target.value) * 100); return c; })} /></label>
                <label className="sm:col-span-3">Announcement<input value={m.announcement || ''}
                  onChange={(e) => patch((c) => { c.markets[i].announcement = e.target.value; return c; })} /></label>
                <label className="sm:col-span-3">Tax / import-charge note<input value={m.taxNote || ''}
                  onChange={(e) => patch((c) => { c.markets[i].taxNote = e.target.value; return c; })} /></label>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h3 className="text-xl">Exchange rates (PKR per 1 unit)</h3>
        <p className="mt-1 text-sm text-walnut-muted">Manual override here; optional API integration can update the same table. Fixed market prices (product_market_prices) override conversion.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {config.rates.map((r, i) => (
            <label key={r.currency} className="text-sm font-semibold">{r.currency}
              <input type="number" step="0.01" value={r.microPkrPerUnit / 1_000_000}
                onChange={(e) => patch((c) => { c.rates[i].microPkrPerUnit = Math.round(Number(e.target.value) * 1_000_000); c.rates[i].source = 'manual'; c.rates[i].updatedAt = new Date().toISOString(); return c; })} />
              <span className="mt-1 flex items-center gap-1.5 text-xs font-normal text-walnut-muted">
                <input type="checkbox" className="w-auto" checked={r.isSample}
                  onChange={(e) => patch((c) => { c.rates[i].isSample = e.target.checked; return c; })} />
                sample · updated {new Date(r.updatedAt).toLocaleDateString()}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h3 className="text-xl">Shipping zones &amp; rates</h3>
        <div className="mt-3 space-y-3">
          {config.shippingRates.map((r, i) => {
            const zone = config.zones.find((z) => z.id === r.zoneId);
            return (
              <div key={r.id} className="grid items-end gap-3 rounded-xl border border-gold/25 p-3 text-sm sm:grid-cols-6">
                <p className="font-semibold">{zone?.name} · <span className="capitalize">{r.service}</span>
                  <span className="block text-xs font-normal text-walnut-muted">{zone?.countries.join(', ')}</span></p>
                <label>Kind<select value={r.kind} onChange={(e) => patch((c) => { c.shippingRates[i].kind = e.target.value as 'flat' | 'weight'; return c; })}>
                  <option value="flat">Flat</option><option value="weight">Weight</option></select></label>
                <label>{r.kind === 'flat' ? 'Flat (Rs)' : 'Base (Rs)'}<input type="number"
                  value={(r.kind === 'flat' ? r.flatMinorPkr : r.baseMinorPkr) / 100}
                  onChange={(e) => patch((c) => { const v = Math.round(Number(e.target.value) * 100); if (c.shippingRates[i].kind === 'flat') c.shippingRates[i].flatMinorPkr = v; else c.shippingRates[i].baseMinorPkr = v; return c; })} /></label>
                <label>Per kg (Rs)<input type="number" value={r.perKgMinorPkr / 100}
                  onChange={(e) => patch((c) => { c.shippingRates[i].perKgMinorPkr = Math.round(Number(e.target.value) * 100); return c; })} /></label>
                <label>Free over (Rs)<input type="number" value={r.freeThresholdMinorPkr / 100}
                  onChange={(e) => patch((c) => { c.shippingRates[i].freeThresholdMinorPkr = Math.round(Number(e.target.value) * 100); return c; })} /></label>
                <label className="flex items-center gap-1.5"><input type="checkbox" className="w-auto" checked={r.active}
                  onChange={(e) => patch((c) => { c.shippingRates[i].active = e.target.checked; return c; })} /> Active
                  <input type="checkbox" className="w-auto" checked={r.isSample}
                    onChange={(e) => patch((c) => { c.shippingRates[i].isSample = e.target.checked; return c; })} /> Sample</label>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-walnut-muted">Countries outside active zones are blocked at checkout with a quote request — no invented prices. Oversized orders (&gt;{config.oversizedWeightGrams / 1000}kg packed) also go to quote.</p>
      </section>

      <section className="card p-5">
        <h3 className="text-xl">Payment methods by market</h3>
        <div className="mt-3 space-y-3">
          {config.paymentMethods.map((m, i) => (
            <div key={m.id} className="rounded-xl border border-gold/25 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-semibold">{m.name}</p>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" className="w-auto" checked={m.active} disabled={m.id === 'binance'}
                    onChange={(e) => patch((c) => { c.paymentMethods[i].active = e.target.checked; return c; })} /> Active</label>
                <span className="text-xs text-walnut-muted">Countries: {m.countries.join(', ') || 'none'} · settles in {m.paymentCurrency} · {m.verification} verification</span>
                {m.note && <span className="text-xs text-gold-dark">{m.note}</span>}
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label>Countries (comma codes, * = all)<input value={m.countries.join(',')}
                  onChange={(e) => patch((c) => { c.paymentMethods[i].countries = e.target.value.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean); return c; })} /></label>
                <label>Receiving details (shown only when active)<input value={m.receivingDetails}
                  onChange={(e) => patch((c) => { c.paymentMethods[i].receivingDetails = e.target.value; return c; })} /></label>
                <label className="sm:col-span-2">Instructions<textarea rows={2} value={m.instructions}
                  onChange={(e) => patch((c) => { c.paymentMethods[i].instructions = e.target.value; return c; })} /></label>
                <label>Min order (Rs)<input type="number" value={m.minMinorPkr / 100}
                  onChange={(e) => patch((c) => { c.paymentMethods[i].minMinorPkr = Math.round(Number(e.target.value) * 100); return c; })} /></label>
                <label>Max order (Rs, 0 = none)<input type="number" value={m.maxMinorPkr / 100}
                  onChange={(e) => patch((c) => { c.paymentMethods[i].maxMinorPkr = Math.round(Number(e.target.value) * 100); return c; })} /></label>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-walnut-muted">Manual payments stay pending until an admin verifies receipt — a reference/screenshot alone never marks an order paid. Binance stays inactive; no crypto transfers.</p>
      </section>
    </div>
  );
}
