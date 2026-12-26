'use client';
import { DEFAULT_MARKET_CONFIG, type MarketConfig } from './markets';
import { getBrowserSupabase, isSupabaseConfigured } from './supabase';

const KEY = 'madera_market_config_demo';
export const marketsDemo = !isSupabaseConfigured;

export async function loadAdminMarketConfig(): Promise<{ config: MarketConfig; source: string }> {
  try {
    const res = await fetch('/api/markets');
    if (res.ok) { const d = await res.json(); return { config: { ...DEFAULT_MARKET_CONFIG, ...d.config }, source: d.source }; }
  } catch { /* fall through */ }
  try { const raw = localStorage.getItem(KEY); if (raw) return { config: JSON.parse(raw), source: 'demo-local' }; } catch { /* ignore */ }
  return { config: JSON.parse(JSON.stringify(DEFAULT_MARKET_CONFIG)), source: 'seed' };
}

/** Save market config. Demo: localStorage. Supabase: admin session + RLS. */
export async function saveAdminMarketConfig(config: MarketConfig): Promise<string> {
  const sb = getBrowserSupabase();
  if (!sb) { localStorage.setItem(KEY, JSON.stringify(config)); return 'Saved locally (demo). Connect Supabase + run migration 0002 for live config.'; }
  const up = async (table: string, rows: Record<string, unknown>[], conflict = 'id') => {
    if (!rows.length) return;
    const { error } = await sb.from(table).upsert(rows, { onConflict: conflict });
    if (error) throw new Error(`${table}: ${error.message} (has migration 0002 run?)`);
  };
  await up('markets', config.markets.map((m) => ({
    id: m.id, name: m.name, active: m.active, is_default: Boolean(m.isDefault), default_currency: m.defaultCurrency,
    language: m.language, price_adjustment_bps: m.priceAdjustmentBps, packaging_minor_pkr: m.packagingMinorPkr,
    discount_bps: m.discountBps, announcement: m.announcement || null, tax_note: m.taxNote || null,
  })));
  await sb.from('market_countries').delete().neq('market_id', '');
  await up('market_countries', config.markets.flatMap((m) => m.countries.map((c) => ({ market_id: m.id, country_code: c }))), 'market_id,country_code');
  await up('exchange_rates', config.rates.map((r) => ({
    currency: r.currency, micro_pkr_per_unit: r.microPkrPerUnit, source: r.source, is_sample: r.isSample,
    updated_at: new Date().toISOString(),
  })), 'currency');
  await up('shipping_zones', config.zones.map((z) => ({ id: z.id, name: z.name, countries: z.countries, active: z.active, customs_note: z.customsNote })));
  await up('shipping_rates', config.shippingRates.map((r) => ({
    id: r.id, zone_id: r.zoneId, service: r.service, kind: r.kind, flat_minor_pkr: r.flatMinorPkr,
    per_kg_minor_pkr: r.perKgMinorPkr, base_minor_pkr: r.baseMinorPkr, free_threshold_minor_pkr: r.freeThresholdMinorPkr,
    min_days: r.minDays, max_days: r.maxDays, active: r.active, is_sample: r.isSample,
  })));
  await up('market_payment_methods', config.paymentMethods.map((m) => ({
    method_id: m.id, name: m.name, active: m.id === 'binance' ? false : m.active, countries: m.countries,
    currencies: m.currencies, payment_currency: m.paymentCurrency, min_minor_pkr: m.minMinorPkr,
    max_minor_pkr: m.maxMinorPkr, instructions: m.instructions, receiving_details: m.receivingDetails,
    verification: m.verification, reference_required: m.referenceRequired, expiry_hours: m.expiryHours, note: m.note || null,
  })), 'method_id');
  return 'Market configuration saved — live without redeploy.';
}
