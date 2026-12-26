import { DEFAULT_MARKET_CONFIG, type MarketConfig } from './markets';
import { getServiceSupabase } from './supabase';

// Server-side market config: database (admin-managed, migration 0002) when
// available, otherwise the labelled sample seed. Never throws — a missing
// table (migration not run yet) falls back to seed so the store stays up.
export async function loadMarketConfig(): Promise<{ config: MarketConfig; source: 'database' | 'seed' }> {
  const sb = getServiceSupabase();
  if (!sb) return { config: DEFAULT_MARKET_CONFIG, source: 'seed' };
  try {
    const [markets, countries, rates, zones, shipRates, payments, fixed] = await Promise.all([
      sb.from('markets').select('*'), sb.from('market_countries').select('*'),
      sb.from('exchange_rates').select('*'), sb.from('shipping_zones').select('*'),
      sb.from('shipping_rates').select('*'), sb.from('market_payment_methods').select('*'),
      sb.from('product_market_prices').select('*, products(slug)'),
    ]);
    if (markets.error || !markets.data?.length) return { config: DEFAULT_MARKET_CONFIG, source: 'seed' };
    const cfg: MarketConfig = JSON.parse(JSON.stringify(DEFAULT_MARKET_CONFIG));
    cfg.markets = markets.data.map((m: Record<string, unknown>) => ({
      id: String(m.id), name: String(m.name), active: Boolean(m.active), isDefault: Boolean(m.is_default),
      countries: (countries.data || []).filter((c: Record<string, unknown>) => c.market_id === m.id).map((c: Record<string, unknown>) => String(c.country_code)),
      defaultCurrency: m.default_currency as MarketConfig['markets'][0]['defaultCurrency'],
      language: m.language === 'ur' ? 'ur' : 'en',
      priceAdjustmentBps: Number(m.price_adjustment_bps || 0), packagingMinorPkr: Number(m.packaging_minor_pkr || 0),
      discountBps: Number(m.discount_bps || 0), announcement: m.announcement ? String(m.announcement) : undefined,
      taxNote: m.tax_note ? String(m.tax_note) : undefined,
    }));
    if (rates.data?.length) cfg.rates = rates.data.map((r: Record<string, unknown>) => ({
      currency: r.currency as MarketConfig['rates'][0]['currency'], microPkrPerUnit: Number(r.micro_pkr_per_unit),
      updatedAt: String(r.updated_at), source: (r.source as 'sample' | 'manual' | 'api') || 'manual', isSample: Boolean(r.is_sample),
    }));
    if (zones.data?.length) cfg.zones = zones.data.map((z: Record<string, unknown>) => ({
      id: String(z.id), name: String(z.name), countries: (z.countries as string[]) || [], active: Boolean(z.active),
      customsNote: String(z.customs_note || ''),
    }));
    if (shipRates.data?.length) cfg.shippingRates = shipRates.data.map((r: Record<string, unknown>) => ({
      id: String(r.id), zoneId: String(r.zone_id), service: r.service as 'standard' | 'express',
      kind: r.kind as 'flat' | 'weight', flatMinorPkr: Number(r.flat_minor_pkr || 0),
      perKgMinorPkr: Number(r.per_kg_minor_pkr || 0), baseMinorPkr: Number(r.base_minor_pkr || 0),
      freeThresholdMinorPkr: Number(r.free_threshold_minor_pkr || 0),
      minDays: Number(r.min_days || 0), maxDays: Number(r.max_days || 0),
      active: Boolean(r.active), isSample: Boolean(r.is_sample),
    }));
    if (payments.data?.length) cfg.paymentMethods = payments.data.map((p: Record<string, unknown>) => ({
      id: p.method_id as MarketConfig['paymentMethods'][0]['id'], name: String(p.name), active: Boolean(p.active),
      countries: (p.countries as string[]) || [], currencies: (p.currencies as MarketConfig['paymentMethods'][0]['currencies']) || [],
      paymentCurrency: p.payment_currency as MarketConfig['paymentMethods'][0]['paymentCurrency'],
      minMinorPkr: Number(p.min_minor_pkr || 0), maxMinorPkr: Number(p.max_minor_pkr || 0),
      instructions: String(p.instructions || ''), receivingDetails: String(p.receiving_details || ''),
      verification: p.verification === 'automated' ? 'automated' : 'manual',
      referenceRequired: Boolean(p.reference_required), expiryHours: Number(p.expiry_hours || 0),
      note: p.note ? String(p.note) : undefined,
    }));
    cfg.fixedPrices = {};
    for (const f of fixed.data || []) {
      const slug = (f.products as { slug: string } | null)?.slug;
      if (slug) cfg.fixedPrices[`${f.market_id}:${slug}`] = Number(f.price_minor);
    }
    return { config: cfg, source: 'database' };
  } catch { return { config: DEFAULT_MARKET_CONFIG, source: 'seed' }; }
}
