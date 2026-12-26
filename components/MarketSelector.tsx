'use client';
import { Check, Globe, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useMarket } from './MarketProvider';
import { CURRENCIES, countryDef, flagEmoji, searchCountries, type CurrencyCode, type LanguageCode } from '@/lib/markets';

export default function MarketSelector({ compact = false }: { compact?: boolean }) {
  const { pref, setCountry, setCurrency, setLanguage, canShipTo, tr } = useMarket();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const current = countryDef(pref.country);
  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-ivory/80 px-3 py-1.5 text-xs font-semibold hover:bg-sand">
        <Globe size={14} className="text-gold-dark" />
        <span aria-hidden>{flagEmoji(pref.country)}</span>
        {!compact && <span className="hidden sm:inline">{current?.name || pref.country} · </span>}
        <span>{pref.currency}</span>
      </button>
      {open && (
        <div className="absolute end-0 z-50 mt-2 w-[min(92vw,340px)] rounded-2xl border border-gold/30 bg-ivory p-3 shadow-xl" role="listbox">
          <p className="text-xs font-bold uppercase tracking-wide text-walnut-muted">{tr('country')} / {tr('currency')}</p>
          <p className="mt-1 text-xs text-walnut-muted">
            {pref.manual ? tr('manual') : `${tr('detected')}: ${flagEmoji(pref.country)} ${current?.name || pref.country}`}
            {' · '}{canShipTo(pref.country) ? 'Shipping available' : 'Shipping not available yet'}
          </p>
          <div className="relative mt-2">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-walnut-muted" />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search country…"
              className="w-full rounded-xl border border-gold/40 bg-white/70 py-2 pe-3 ps-9 text-sm" />
          </div>
          <ul className="mt-2 max-h-56 overflow-y-auto">
            {searchCountries(query).map((c) => (
              <li key={c.code}>
                <button type="button" onClick={() => { setCountry(c.code); setOpen(false); }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-sand ${c.code === pref.country ? 'bg-cream font-semibold' : ''}`}>
                  <span aria-hidden>{flagEmoji(c.code)}</span>
                  <span className="flex-1">{c.name}</span>
                  <span className="text-xs text-walnut-muted">{c.currency}</span>
                  {!canShipTo(c.code) && <span className="rounded-full bg-sand px-1.5 text-[10px] text-walnut-muted">quote</span>}
                  {c.code === pref.country && <Check size={14} className="text-gold-dark" />}
                </button>
              </li>
            ))}
            {searchCountries(query).length === 0 && <li className="px-2 py-3 text-sm text-walnut-muted">No country found.</li>}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gold/20 pt-3">
            <label className="text-xs font-semibold">{tr('currency')}
              <select value={pref.currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1 w-full rounded-lg border border-gold/40 bg-white/70 px-2 py-1.5 text-sm">
                {CURRENCIES.filter((c) => c.active).map((c) => <option key={c.code} value={c.code}>{c.code} {c.symbol}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold">Language / زبان
              <select value={pref.language} onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="mt-1 w-full rounded-lg border border-gold/40 bg-white/70 px-2 py-1.5 text-sm">
                <option value="en">English</option><option value="ur">اردو (Urdu)</option>
              </select>
            </label>
          </div>
          <p className="mt-2 text-[11px] text-walnut-muted">Prices update instantly; your cart is kept. No account needed.</p>
        </div>
      )}
    </div>
  );
}
