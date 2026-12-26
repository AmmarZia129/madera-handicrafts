'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_MARKET_CONFIG, convertFromPkrMinor, countryDef, formatMinor, marketForCountry,
  pkrMajorToMinor, resolvePreference, shippingAvailable, t,
  type CurrencyCode, type LanguageCode, type Market, type MarketConfig, type MarketPreference,
} from '@/lib/markets';

interface MarketCtx {
  config: MarketConfig; pref: MarketPreference; market?: Market; ready: boolean;
  setCountry: (code: string) => void; setCurrency: (c: CurrencyCode) => void; setLanguage: (l: LanguageCode) => void;
  formatPkr: (pkrMajor: number) => string; formatMinorDisplay: (minor: number) => string;
  convertPkrMajor: (pkrMajor: number) => number; canShipTo: (code: string) => boolean;
  tr: (key: string) => string;
}
const Ctx = createContext<MarketCtx | null>(null);
const KEY = 'madera_market_pref';

function readManual(): Partial<MarketPreference> | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); if (p?.manual) return p; }
    const cookie = document.cookie.split('; ').find((c) => c.startsWith(`${KEY}=`));
    if (cookie) { const p = JSON.parse(decodeURIComponent(cookie.split('=').slice(1).join('='))); if (p?.manual) return p; }
  } catch { /* ignore */ }
  return null;
}
function persist(pref: MarketPreference) {
  try {
    localStorage.setItem(KEY, JSON.stringify(pref));
    document.cookie = `${KEY}=${encodeURIComponent(JSON.stringify(pref))}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  } catch { /* ignore */ }
}

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<MarketConfig>(DEFAULT_MARKET_CONFIG);
  const [pref, setPref] = useState<MarketPreference>(() => resolvePreference(DEFAULT_MARKET_CONFIG, {}));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let cfg = DEFAULT_MARKET_CONFIG; let detected: string | null = null;
      try {
        const [cfgRes, geoRes] = await Promise.all([fetch('/api/markets'), fetch('/api/geo')]);
        if (cfgRes.ok) cfg = { ...DEFAULT_MARKET_CONFIG, ...(await cfgRes.json()).config };
        if (geoRes.ok) detected = (await geoRes.json()).country || null;
      } catch { /* offline/demo: seed config + default market */ }
      if (cancelled) return;
      setConfig(cfg);
      const manual = readManual();
      const resolved = resolvePreference(cfg, { manual, detectedCountry: detected });
      setPref(resolved);
      if (manual) persist(resolved);
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    document.documentElement.lang = pref.language;
    document.documentElement.dir = pref.language === 'ur' ? 'rtl' : 'ltr';
  }, [pref.language]);

  const update = useCallback((next: MarketPreference) => { setPref(next); persist(next); }, []);
  const value = useMemo<MarketCtx>(() => ({
    config, pref, ready, market: marketForCountry(config, pref.country),
    setCountry: (code) => {
      const market = marketForCountry(config, code);
      update({ ...pref, country: code.toUpperCase(), manual: true, currency: market?.defaultCurrency || countryDef(code)?.currency || pref.currency });
    },
    setCurrency: (currency) => update({ ...pref, currency, manual: true }),
    setLanguage: (language) => update({ ...pref, language, manual: true }),
    formatPkr: (pkrMajor) => formatMinor(convertFromPkrMinor(pkrMajorToMinor(pkrMajor), pref.currency, config, { roundDisplay: true }), pref.currency, pref.language),
    formatMinorDisplay: (minor) => formatMinor(minor, pref.currency, pref.language),
    convertPkrMajor: (pkrMajor) => convertFromPkrMinor(pkrMajorToMinor(pkrMajor), pref.currency, config, { roundDisplay: true }),
    canShipTo: (code) => shippingAvailable(config, code),
    tr: (key) => t(pref.language, key),
  }), [config, pref, ready, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useMarket(): MarketCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useMarket outside MarketProvider');
  return ctx;
}
