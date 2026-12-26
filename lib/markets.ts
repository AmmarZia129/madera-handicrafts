// International markets engine (Section 29) — pure logic, shared by UI,
// server API and tests. Money is ALWAYS integer minor units (paisa/cents);
// exchange rates are integer micro-PKR per 1 major unit, so no floating
// point ever touches a financial calculation (BigInt division + rounding).

export type CurrencyCode = 'PKR' | 'USD' | 'GBP' | 'EUR' | 'AED' | 'CAD' | 'AUD' | 'SAR';
export type LanguageCode = 'en' | 'ur';

export interface CurrencyDef {
  code: CurrencyCode; symbol: string; name: string; exponent: number;
  /** Display-price rounding step in minor units (e.g. PKR 100 = nearest rupee). */
  roundingStepMinor: number; active: boolean;
}
export const CURRENCIES: CurrencyDef[] = [
  { code: 'PKR', symbol: 'Rs', name: 'Pakistani Rupee', exponent: 2, roundingStepMinor: 100, active: true },
  { code: 'USD', symbol: '$', name: 'US Dollar', exponent: 2, roundingStepMinor: 100, active: true },
  { code: 'GBP', symbol: '£', name: 'British Pound', exponent: 2, roundingStepMinor: 100, active: true },
  { code: 'EUR', symbol: '€', name: 'Euro', exponent: 2, roundingStepMinor: 100, active: true },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', exponent: 2, roundingStepMinor: 100, active: true },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', exponent: 2, roundingStepMinor: 100, active: true },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', exponent: 2, roundingStepMinor: 100, active: true },
  { code: 'SAR', symbol: 'ر.س', name: 'Saudi Riyal', exponent: 2, roundingStepMinor: 100, active: true },
];
export const currencyDef = (c: string): CurrencyDef => CURRENCIES.find((x) => x.code === c) || CURRENCIES[0];

export interface CountryDef { code: string; name: string; currency: CurrencyCode; dial: string; postalPattern?: string; postalHint?: string }
const C = (code: string, name: string, currency: CurrencyCode, dial: string, postalPattern?: string, postalHint?: string): CountryDef =>
  ({ code, name, currency, dial, postalPattern, postalHint });
export const COUNTRIES: CountryDef[] = [
  C('PK', 'Pakistan', 'PKR', '+92', '^\\d{5}$', '5 digits'),
  C('US', 'United States', 'USD', '+1', '^\\d{5}(-\\d{4})?$', 'ZIP 12345'),
  C('GB', 'United Kingdom', 'GBP', '+44', '^[A-Za-z]{1,2}\\d[A-Za-z\\d]?\\s?\\d[A-Za-z]{2}$', 'e.g. SW1A 1AA'),
  C('AE', 'United Arab Emirates', 'AED', '+971'),
  C('SA', 'Saudi Arabia', 'SAR', '+966', '^\\d{5}$', '5 digits'),
  C('CA', 'Canada', 'CAD', '+1', '^[A-Za-z]\\d[A-Za-z][ -]?\\d[A-Za-z]\\d$', 'e.g. K1A 0B1'),
  C('AU', 'Australia', 'AUD', '+61', '^\\d{4}$', '4 digits'),
  C('DE', 'Germany', 'EUR', '+49', '^\\d{5}$'), C('FR', 'France', 'EUR', '+33', '^\\d{5}$'),
  C('IT', 'Italy', 'EUR', '+39', '^\\d{5}$'), C('ES', 'Spain', 'EUR', '+34', '^\\d{5}$'),
  C('NL', 'Netherlands', 'EUR', '+31', '^\\d{4}\\s?[A-Za-z]{2}$'),
  C('BE', 'Belgium', 'EUR', '+32', '^\\d{4}$'), C('AT', 'Austria', 'EUR', '+43', '^\\d{4}$'),
  C('IE', 'Ireland', 'EUR', '+353'), C('PT', 'Portugal', 'EUR', '+351', '^\\d{4}-\\d{3}$'),
  C('FI', 'Finland', 'EUR', '+358', '^\\d{5}$'), C('GR', 'Greece', 'EUR', '+30', '^\\d{5}$'),
  C('IN', 'India', 'USD', '+91', '^\\d{6}$'), C('BD', 'Bangladesh', 'USD', '+880', '^\\d{4}$'),
  C('LK', 'Sri Lanka', 'USD', '+94'), C('NP', 'Nepal', 'USD', '+977'),
  C('QA', 'Qatar', 'USD', '+974'), C('KW', 'Kuwait', 'USD', '+965'), C('OM', 'Oman', 'USD', '+968'),
  C('BH', 'Bahrain', 'USD', '+973'), C('TR', 'Türkiye', 'USD', '+90', '^\\d{5}$'),
  C('MY', 'Malaysia', 'USD', '+60', '^\\d{5}$'), C('SG', 'Singapore', 'USD', '+65', '^\\d{6}$'),
  C('JP', 'Japan', 'USD', '+81', '^\\d{3}-\\d{4}$'), C('KR', 'South Korea', 'USD', '+82', '^\\d{5}$'),
  C('CN', 'China', 'USD', '+86', '^\\d{6}$'), C('NZ', 'New Zealand', 'AUD', '+64', '^\\d{4}$'),
  C('ZA', 'South Africa', 'USD', '+27', '^\\d{4}$'), C('NG', 'Nigeria', 'USD', '+234'),
  C('KE', 'Kenya', 'USD', '+254'), C('EG', 'Egypt', 'USD', '+20'),
  C('CH', 'Switzerland', 'EUR', '+41', '^\\d{4}$'), C('NO', 'Norway', 'EUR', '+47', '^\\d{4}$'),
  C('SE', 'Sweden', 'EUR', '+46'), C('DK', 'Denmark', 'EUR', '+45', '^\\d{4}$'),
  C('PL', 'Poland', 'EUR', '+48', '^\\d{2}-\\d{3}$'), C('CZ', 'Czechia', 'EUR', '+420'),
  C('BR', 'Brazil', 'USD', '+55'), C('MX', 'Mexico', 'USD', '+52', '^\\d{5}$'),
  C('AR', 'Argentina', 'USD', '+54'), C('CL', 'Chile', 'USD', '+56'),
];
export const countryDef = (code: string): CountryDef | undefined => COUNTRIES.find((c) => c.code === code?.toUpperCase());
export function flagEmoji(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) return '🌐';
  return String.fromCodePoint(...code.toUpperCase().split('').map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}
export function searchCountries(q: string): CountryDef[] {
  const s = q.trim().toLowerCase();
  if (!s) return COUNTRIES;
  return COUNTRIES.filter((c) => c.name.toLowerCase().includes(s) || c.code.toLowerCase() === s || c.currency.toLowerCase().includes(s));
}
export function validPostal(country: string, postal: string): boolean {
  const def = countryDef(country);
  if (!def?.postalPattern) return true; // no strict format known — don't block
  if (!postal.trim()) return false;
  return new RegExp(def.postalPattern).test(postal.trim());
}
export function validIntlPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

// ---------- Config (seed = SAMPLE rates, labelled, admin-editable) ----------
export interface ExchangeRate { currency: CurrencyCode; /** micro-PKR per 1 major unit, e.g. 278.50 PKR/USD = 278_500_000 */ microPkrPerUnit: number; updatedAt: string; source: 'sample' | 'manual' | 'api'; isSample: boolean }
export interface Market {
  id: string; name: string; countries: string[]; active: boolean; isDefault?: boolean;
  defaultCurrency: CurrencyCode; language: LanguageCode;
  /** basis points added to converted prices, e.g. 500 = +5% */ priceAdjustmentBps: number;
  /** international packaging/handling added per order, PKR minor */ packagingMinorPkr: number;
  /** market discount bps */ discountBps: number;
  announcement?: string; taxNote?: string;
}
export interface ShippingRate {
  id: string; zoneId: string; service: 'standard' | 'express';
  kind: 'flat' | 'weight'; flatMinorPkr: number; perKgMinorPkr: number; baseMinorPkr: number;
  freeThresholdMinorPkr: number; // 0 = never free
  minDays: number; maxDays: number; active: boolean; isSample: boolean;
}
export interface ShippingZone { id: string; name: string; countries: string[]; active: boolean; customsNote: string }
export type IntlPaymentMethod = 'easypaisa' | 'sadapay' | 'bank_transfer' | 'cod' | 'payoneer' | 'nsave' | 'binance';
export interface PaymentMethodConfig {
  id: IntlPaymentMethod; name: string; active: boolean; countries: string[]; // ['*'] = all
  currencies: CurrencyCode[]; paymentCurrency: CurrencyCode;
  minMinorPkr: number; maxMinorPkr: number; // 0 max = no limit
  instructions: string; receivingDetails: string;
  verification: 'manual' | 'automated'; referenceRequired: boolean;
  expiryHours: number; note?: string;
}
export interface MarketConfig {
  markets: Market[]; rates: ExchangeRate[]; zones: ShippingZone[]; shippingRates: ShippingRate[];
  paymentMethods: PaymentMethodConfig[];
  /** fixed market prices: `${marketId}:${productSlug}` -> minor units of market currency */
  fixedPrices: Record<string, number>;
  oversizedWeightGrams: number; defaultPackedWeightGrams: number;
  reportingCurrency: CurrencyCode;
}
const SAMPLE_AT = '2026-12-26T00:00:00.000Z';
const rate = (currency: CurrencyCode, pkrPerUnitTimes100: number): ExchangeRate => ({
  currency, microPkrPerUnit: pkrPerUnitTimes100 * 10_000, updatedAt: SAMPLE_AT, source: 'sample', isSample: true,
});
export const DEFAULT_MARKET_CONFIG: MarketConfig = {
  markets: [
    { id: 'pk', name: 'Pakistan', countries: ['PK'], active: true, isDefault: true, defaultCurrency: 'PKR', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 0, discountBps: 0, taxNote: 'Prices include applicable local charges where stated.' },
    { id: 'us', name: 'United States', countries: ['US'], active: true, defaultCurrency: 'USD', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 150_000, discountBps: 0, announcement: 'International shipping from Pakistan — customs/import charges may apply on delivery.', taxNote: 'Import duties/taxes are the buyer’s responsibility unless stated otherwise.' },
    { id: 'gb', name: 'United Kingdom', countries: ['GB'], active: true, defaultCurrency: 'GBP', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 150_000, discountBps: 0, taxNote: 'Import VAT/duties may apply on delivery.' },
    { id: 'eu', name: 'Europe', countries: ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'IE', 'PT', 'FI', 'GR'], active: true, defaultCurrency: 'EUR', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 150_000, discountBps: 0, taxNote: 'Import VAT/duties may apply on delivery.' },
    { id: 'gulf', name: 'Gulf (UAE & Saudi Arabia)', countries: ['AE', 'SA'], active: true, defaultCurrency: 'AED', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 100_000, discountBps: 0 },
    { id: 'ca', name: 'Canada', countries: ['CA'], active: true, defaultCurrency: 'CAD', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 150_000, discountBps: 0 },
    { id: 'au', name: 'Australia & New Zealand', countries: ['AU', 'NZ'], active: true, defaultCurrency: 'AUD', language: 'en', priceAdjustmentBps: 0, packagingMinorPkr: 150_000, discountBps: 0 },
  ],
  // SAMPLE rates only — admin must confirm live rates before relying on them.
  rates: [rate('PKR', 100), rate('USD', 27850), rate('GBP', 35300), rate('EUR', 30100), rate('AED', 7580), rate('CAD', 19900), rate('AUD', 18100), rate('SAR', 7430)],
  zones: [
    { id: 'zone-pk', name: 'Pakistan', countries: ['PK'], active: true, customsNote: '' },
    { id: 'zone-us', name: 'United States', countries: ['US'], active: true, customsNote: 'Customs/import charges may apply and are payable by the buyer.' },
    { id: 'zone-gb', name: 'United Kingdom', countries: ['GB'], active: true, customsNote: 'Import VAT/duties may apply and are payable by the buyer.' },
    { id: 'zone-eu', name: 'Europe', countries: ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'IE', 'PT', 'FI', 'GR'], active: true, customsNote: 'Import VAT/duties may apply and are payable by the buyer.' },
    { id: 'zone-gulf', name: 'Gulf', countries: ['AE', 'SA'], active: true, customsNote: 'Customs/import charges may apply and are payable by the buyer.' },
    { id: 'zone-ca-au', name: 'Canada / Australia / NZ', countries: ['CA', 'AU', 'NZ'], active: true, customsNote: 'Customs/import charges may apply and are payable by the buyer.' },
  ],
  shippingRates: [
    { id: 'pk-std', zoneId: 'zone-pk', service: 'standard', kind: 'flat', flatMinorPkr: 35_000, perKgMinorPkr: 0, baseMinorPkr: 0, freeThresholdMinorPkr: 1_500_000, minDays: 2, maxDays: 5, active: true, isSample: false },
    { id: 'pk-exp', zoneId: 'zone-pk', service: 'express', kind: 'flat', flatMinorPkr: 70_000, perKgMinorPkr: 0, baseMinorPkr: 0, freeThresholdMinorPkr: 0, minDays: 1, maxDays: 2, active: true, isSample: true },
    { id: 'us-std', zoneId: 'zone-us', service: 'standard', kind: 'weight', flatMinorPkr: 0, baseMinorPkr: 450_000, perKgMinorPkr: 180_000, freeThresholdMinorPkr: 0, minDays: 10, maxDays: 21, active: true, isSample: true },
    { id: 'us-exp', zoneId: 'zone-us', service: 'express', kind: 'weight', flatMinorPkr: 0, baseMinorPkr: 800_000, perKgMinorPkr: 320_000, freeThresholdMinorPkr: 0, minDays: 5, maxDays: 10, active: true, isSample: true },
    { id: 'gb-std', zoneId: 'zone-gb', service: 'standard', kind: 'weight', flatMinorPkr: 0, baseMinorPkr: 420_000, perKgMinorPkr: 170_000, freeThresholdMinorPkr: 0, minDays: 9, maxDays: 18, active: true, isSample: true },
    { id: 'eu-std', zoneId: 'zone-eu', service: 'standard', kind: 'weight', flatMinorPkr: 0, baseMinorPkr: 420_000, perKgMinorPkr: 170_000, freeThresholdMinorPkr: 0, minDays: 9, maxDays: 20, active: true, isSample: true },
    { id: 'gulf-std', zoneId: 'zone-gulf', service: 'standard', kind: 'weight', flatMinorPkr: 0, baseMinorPkr: 300_000, perKgMinorPkr: 120_000, freeThresholdMinorPkr: 0, minDays: 5, maxDays: 12, active: true, isSample: true },
    { id: 'caau-std', zoneId: 'zone-ca-au', service: 'standard', kind: 'weight', flatMinorPkr: 0, baseMinorPkr: 500_000, perKgMinorPkr: 200_000, freeThresholdMinorPkr: 0, minDays: 12, maxDays: 25, active: true, isSample: true },
  ],
  paymentMethods: [
    { id: 'easypaisa', name: 'Easypaisa', active: true, countries: ['PK'], currencies: ['PKR'], paymentCurrency: 'PKR', minMinorPkr: 0, maxMinorPkr: 0, instructions: 'Send payment to Easypaisa: +92 344 1940911. After paying, submit your transaction ID for verification.', receivingDetails: '+92 344 1940911', verification: 'manual', referenceRequired: true, expiryHours: 48 },
    { id: 'sadapay', name: 'SadaPay', active: true, countries: ['PK'], currencies: ['PKR'], paymentCurrency: 'PKR', minMinorPkr: 0, maxMinorPkr: 0, instructions: 'Send payment to SadaPay: +92 342 7462360. After paying, submit your transaction ID for verification.', receivingDetails: '+92 342 7462360', verification: 'manual', referenceRequired: true, expiryHours: 48 },
    { id: 'bank_transfer', name: 'Bank transfer', active: true, countries: ['PK'], currencies: ['PKR'], paymentCurrency: 'PKR', minMinorPkr: 0, maxMinorPkr: 0, instructions: 'Bank transfer details will be shared on WhatsApp after order confirmation. This is a manual transfer, not an automated gateway.', receivingDetails: '', verification: 'manual', referenceRequired: true, expiryHours: 72 },
    { id: 'cod', name: 'Cash on Delivery', active: true, countries: ['PK'], currencies: ['PKR'], paymentCurrency: 'PKR', minMinorPkr: 0, maxMinorPkr: 0, instructions: 'Pay in cash when your order is delivered.', receivingDetails: '', verification: 'manual', referenceRequired: false, expiryHours: 0 },
    { id: 'payoneer', name: 'Payoneer', active: false, countries: ['*'], currencies: ['USD', 'GBP', 'EUR'], paymentCurrency: 'USD', minMinorPkr: 0, maxMinorPkr: 0, instructions: 'Payoneer receiving details shared after confirmation (subject to business account eligibility).', receivingDetails: '', verification: 'manual', referenceRequired: true, expiryHours: 72, note: 'Inactive until business eligibility is confirmed by admin.' },
    { id: 'nsave', name: 'nsave (USD bank transfer)', active: false, countries: ['*'], currencies: ['USD'], paymentCurrency: 'USD', minMinorPkr: 0, maxMinorPkr: 0, instructions: 'USD bank transfer details shared after confirmation (subject to business account eligibility).', receivingDetails: '', verification: 'manual', referenceRequired: true, expiryHours: 72, note: 'Inactive until business eligibility is confirmed by admin.' },
    { id: 'binance', name: 'Binance / crypto', active: false, countries: [], currencies: [], paymentCurrency: 'USD', minMinorPkr: 0, maxMinorPkr: 0, instructions: '', receivingDetails: '', verification: 'manual', referenceRequired: true, expiryHours: 0, note: 'Kept inactive. Cryptocurrency transfers are not implemented.' },
  ],
  fixedPrices: {},
  oversizedWeightGrams: 10_000,
  defaultPackedWeightGrams: 1_000,
  reportingCurrency: 'PKR',
};

// ---------- Money (integer minor units only) ----------
export const pkrMajorToMinor = (major: number): number => Math.round(major * 100);
export const minorToMajor = (minor: number, currency: CurrencyCode): number => minor / 10 ** currencyDef(currency).exponent;

function divRound(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) return 0n;
  const q = numerator / denominator; const r = numerator % denominator;
  const twice = (r < 0n ? -r : r) * 2n;
  if (twice >= (denominator < 0n ? -denominator : denominator)) return q + (numerator < 0n ? -1n : 1n);
  return q;
}
export function roundToStep(minor: number, step: number): number {
  if (step <= 1) return minor;
  return Number(divRound(BigInt(minor), BigInt(step))) * step;
}
export function rateFor(config: MarketConfig, currency: CurrencyCode): ExchangeRate {
  return config.rates.find((r) => r.currency === currency) || DEFAULT_MARKET_CONFIG.rates.find((r) => r.currency === currency)!;
}
/** Convert PKR minor -> currency minor using configured rate (integer math). */
export function convertFromPkrMinor(pkrMinor: number, currency: CurrencyCode, config: MarketConfig, opts: { roundDisplay?: boolean } = {}): number {
  if (currency === 'PKR') return opts.roundDisplay ? roundToStep(pkrMinor, currencyDef('PKR').roundingStepMinor) : pkrMinor;
  const rate = rateFor(config, currency);
  // minor = pkrMinor/100 PKR / (micro/1e6 PKR per unit) * 10^exp
  const exp = BigInt(currencyDef(currency).exponent);
  const numerator = BigInt(Math.trunc(pkrMinor)) * 1_000_000n * 10n ** exp;
  const denominator = 100n * BigInt(rate.microPkrPerUnit);
  const minor = Number(divRound(numerator, denominator));
  return opts.roundDisplay ? roundToStep(minor, currencyDef(currency).roundingStepMinor) : minor;
}
/** Convert currency minor -> PKR minor (for reporting; documented rate). */
export function convertToPkrMinor(minor: number, currency: CurrencyCode, config: MarketConfig): number {
  if (currency === 'PKR') return minor;
  const rate = rateFor(config, currency);
  const exp = BigInt(currencyDef(currency).exponent);
  const numerator = BigInt(Math.trunc(minor)) * BigInt(rate.microPkrPerUnit) * 100n;
  const denominator = 10n ** exp * 1_000_000n;
  return Number(divRound(numerator, denominator));
}
export function formatMinor(minor: number, currency: CurrencyCode, locale = 'en'): string {
  const def = currencyDef(currency);
  try {
    return new Intl.NumberFormat(locale === 'ur' ? 'ur-PK' : 'en', {
      style: 'currency', currency, minimumFractionDigits: minor % 100 === 0 ? 0 : def.exponent,
      maximumFractionDigits: def.exponent,
    }).format(minorToMajor(minor, currency));
  } catch { return `${def.symbol}${minorToMajor(minor, currency).toLocaleString('en')}`; }
}
export const formatPkrMajorAs = (pkrMajor: number, currency: CurrencyCode, config: MarketConfig, locale = 'en'): string =>
  formatMinor(convertFromPkrMinor(pkrMajorToMinor(pkrMajor), currency, config, { roundDisplay: true }), currency, locale);

// ---------- Market resolution / detection ----------
export function marketForCountry(config: MarketConfig, country: string): Market | undefined {
  return config.markets.find((m) => m.active && m.countries.includes(country?.toUpperCase()));
}
export function defaultMarket(config: MarketConfig): Market {
  return config.markets.find((m) => m.isDefault && m.active) || config.markets.find((m) => m.active) || DEFAULT_MARKET_CONFIG.markets[0];
}
export interface MarketPreference { country: string; currency: CurrencyCode; language: LanguageCode; manual: boolean; detectedCountry?: string }
/**
 * Manual selection always wins; otherwise trusted geo country; otherwise
 * configurable default (PK). Never redirects, never needs GPS/IP storage.
 */
export function resolvePreference(config: MarketConfig, input: {
  manual?: Partial<MarketPreference> | null; detectedCountry?: string | null;
}): MarketPreference {
  const detected = input.detectedCountry?.toUpperCase();
  if (input.manual?.country && countryDef(input.manual.country)) {
    const country = input.manual.country.toUpperCase();
    const market = marketForCountry(config, country);
    return {
      country, manual: true, detectedCountry: detected,
      currency: input.manual.currency && currencyDef(input.manual.currency).active ? input.manual.currency : (market?.defaultCurrency || countryDef(country)!.currency),
      language: input.manual.language === 'ur' ? 'ur' : 'en',
    };
  }
  if (detected && countryDef(detected)) {
    const market = marketForCountry(config, detected);
    return { country: detected, manual: false, detectedCountry: detected, currency: market?.defaultCurrency || countryDef(detected)!.currency, language: market?.language || 'en' };
  }
  const dm = defaultMarket(config);
  return { country: dm.countries[0] || 'PK', manual: false, detectedCountry: detected, currency: dm.defaultCurrency, language: dm.language };
}
export function shippingAvailable(config: MarketConfig, country: string): boolean {
  return config.zones.some((z) => z.active && z.countries.includes(country?.toUpperCase()));
}

// ---------- Pricing ----------
export interface PricedProduct { slug: string; pricePkrMajor: number; qty: number; packedWeightGrams?: number; oversized?: boolean }
export function unitPriceMinor(product: { slug: string; pricePkrMajor: number }, market: Market, currency: CurrencyCode, config: MarketConfig): number {
  const fixed = config.fixedPrices[`${market.id}:${product.slug}`];
  if (typeof fixed === 'number' && currency === market.defaultCurrency) return fixed; // fixed market price wins
  let pkrMinor = pkrMajorToMinor(product.pricePkrMajor);
  if (market.priceAdjustmentBps) pkrMinor = Number(divRound(BigInt(pkrMinor) * BigInt(10_000 + market.priceAdjustmentBps), 10_000n));
  return convertFromPkrMinor(pkrMinor, currency, config, { roundDisplay: true });
}
export interface ShippingOption { rateId: string; service: 'standard' | 'express'; minorPkr: number; minDays: number; maxDays: number; isSample: boolean; customsNote: string }
export function shippingOptions(config: MarketConfig, country: string, totalWeightGrams: number, subtotalMinorPkr: number): ShippingOption[] {
  const zone = config.zones.find((z) => z.active && z.countries.includes(country?.toUpperCase()));
  if (!zone) return [];
  return config.shippingRates.filter((r) => r.active && r.zoneId === zone.id).map((r) => {
    let minor = r.kind === 'flat' ? r.flatMinorPkr
      : r.baseMinorPkr + Number(divRound(BigInt(r.perKgMinorPkr) * BigInt(Math.max(0, totalWeightGrams)), 1000n));
    if (r.freeThresholdMinorPkr > 0 && subtotalMinorPkr >= r.freeThresholdMinorPkr) minor = 0;
    return { rateId: r.id, service: r.service, minorPkr: minor, minDays: r.minDays, maxDays: r.maxDays, isSample: r.isSample, customsNote: zone.customsNote };
  });
}
export function eligiblePaymentMethods(config: MarketConfig, country: string, totalMinorPkr: number): PaymentMethodConfig[] {
  return config.paymentMethods.filter((m) => m.active
    && (m.countries.includes('*') || m.countries.includes(country?.toUpperCase()))
    && totalMinorPkr >= m.minMinorPkr && (m.maxMinorPkr === 0 || totalMinorPkr <= m.maxMinorPkr));
}
export interface OrderSnapshot {
  marketId: string; marketCountry: string; shippingCountry: string;
  displayCurrency: CurrencyCode; paymentCurrency: CurrencyCode;
  exchangeRateMicroPkrPerUnit: number; rateIsSample: boolean; rateUpdatedAt: string;
  items: { slug: string; qty: number; unitMinorDisplay: number; unitMinorPkr: number }[];
  subtotalMinorDisplay: number; discountMinorDisplay: number; packagingMinorDisplay: number;
  shippingMinorDisplay: number; totalMinorDisplay: number;
  subtotalMinorPkr: number; discountMinorPkr: number; packagingMinorPkr: number;
  shippingMinorPkr: number; totalMinorPkr: number; totalMinorPayment: number;
  shippingService: string; shippingRateIsSample: boolean; customsNote: string;
  language: LanguageCode; createdAt: string;
}
export function buildSnapshot(input: {
  config: MarketConfig; market: Market; shippingCountry: string; displayCurrency: CurrencyCode;
  paymentCurrency: CurrencyCode; items: PricedProduct[]; couponDiscountMinorPkr: number;
  shipping: ShippingOption; language: LanguageCode;
}): OrderSnapshot {
  const { config, market } = input;
  const items = input.items.map((i) => ({
    slug: i.slug, qty: i.qty,
    unitMinorDisplay: unitPriceMinor(i, market, input.displayCurrency, config),
    unitMinorPkr: pkrMajorToMinor(i.pricePkrMajor),
  }));
  const subtotalDisplay = items.reduce((s, i) => s + i.unitMinorDisplay * i.qty, 0);
  const subtotalPkr = items.reduce((s, i) => s + i.unitMinorPkr * i.qty, 0);
  const marketDiscountPkr = market.discountBps ? Number(divRound(BigInt(subtotalPkr) * BigInt(market.discountBps), 10_000n)) : 0;
  const discountPkr = Math.min(subtotalPkr, input.couponDiscountMinorPkr + marketDiscountPkr);
  const packagingPkr = input.shippingCountry === 'PK' ? 0 : market.packagingMinorPkr;
  const shippingPkr = input.shipping.minorPkr;
  const totalPkr = subtotalPkr - discountPkr + packagingPkr + shippingPkr;
  const conv = (pkr: number) => convertFromPkrMinor(pkr, input.displayCurrency, config);
  const rate = rateFor(config, input.displayCurrency);
  return {
    marketId: market.id, marketCountry: market.countries[0] || input.shippingCountry, shippingCountry: input.shippingCountry,
    displayCurrency: input.displayCurrency, paymentCurrency: input.paymentCurrency,
    exchangeRateMicroPkrPerUnit: rate.microPkrPerUnit, rateIsSample: rate.isSample, rateUpdatedAt: rate.updatedAt,
    items, subtotalMinorDisplay: subtotalDisplay,
    discountMinorDisplay: conv(discountPkr), packagingMinorDisplay: conv(packagingPkr),
    shippingMinorDisplay: conv(shippingPkr),
    totalMinorDisplay: subtotalDisplay - conv(discountPkr) + conv(packagingPkr) + conv(shippingPkr),
    subtotalMinorPkr: subtotalPkr, discountMinorPkr: discountPkr, packagingMinorPkr: packagingPkr,
    shippingMinorPkr: shippingPkr, totalMinorPkr: totalPkr,
    totalMinorPayment: convertFromPkrMinor(totalPkr, input.paymentCurrency, config),
    shippingService: input.shipping.service, shippingRateIsSample: input.shipping.isSample,
    customsNote: input.shipping.customsNote, language: input.language, createdAt: new Date().toISOString(),
  };
}

// ---------- Analytics (aggregate, privacy-conscious) ----------
export interface AnalyticsOrder {
  snapshot?: OrderSnapshot | null; totalPkrMajor: number; status: string; paymentStatus: string;
  utm?: Record<string, string>; items: { name: string; qty: number }[];
}
export function marketAnalytics(orders: AnalyticsOrder[], config: MarketConfig) {
  const group = (keyFn: (o: AnalyticsOrder) => string) => {
    const map = new Map<string, { key: string; orders: number; completed: number; revenueMinorReporting: number; currencies: Record<string, number> }>();
    for (const o of orders) {
      const key = keyFn(o);
      const g = map.get(key) || { key, orders: 0, completed: 0, revenueMinorReporting: 0, currencies: {} };
      g.orders += 1;
      if (o.status === 'Delivered') g.completed += 1;
      if (o.paymentStatus === 'Paid' && o.status !== 'Cancelled') {
        // Convert with documented reporting rate; keep original currency totals separate.
        const snap = o.snapshot;
        const minorPkr = snap ? snap.totalMinorPkr : pkrMajorToMinor(o.totalPkrMajor);
        g.revenueMinorReporting += convertFromPkrMinor(minorPkr, config.reportingCurrency, config);
        const cur = snap?.paymentCurrency || 'PKR';
        g.currencies[cur] = (g.currencies[cur] || 0) + (snap ? snap.totalMinorPayment : minorPkr);
      }
      map.set(key, g);
    }
    return [...map.values()].map((g) => ({ ...g, conversionRate: g.orders ? g.completed / g.orders : 0 }))
      .sort((a, b) => b.orders - a.orders);
  };
  return {
    reportingCurrency: config.reportingCurrency,
    byCountry: group((o) => o.snapshot?.shippingCountry || 'PK'),
    byMarket: group((o) => o.snapshot?.marketId || 'pk'),
    byCurrency: group((o) => o.snapshot?.paymentCurrency || 'PKR'),
    bySource: group((o) => o.utm?.utm_source || (o.utm?.ttclid ? 'tiktok' : 'direct / unknown')),
    byCampaign: group((o) => o.utm?.utm_campaign || '—'),
    byProduct: (() => {
      const map = new Map<string, number>();
      for (const o of orders) for (const i of o.items) map.set(i.name, (map.get(i.name) || 0) + i.qty);
      return [...map.entries()].map(([key, units]) => ({ key, units })).sort((a, b) => b.units - a.units);
    })(),
  };
}

// ---------- i18n (basic UI strings, Urdu RTL) ----------
export const STRINGS: Record<LanguageCode, Record<string, string>> = {
  en: { shop: 'Shop', cart: 'Cart', checkout: 'Checkout', country: 'Country', currency: 'Currency', shippingTo: 'Shipping to', total: 'Total', placeOrder: 'Place order', detected: 'Detected', manual: 'Your selection', unsupported: 'We do not ship to this country yet — request a quote on WhatsApp.', customs: 'Customs/import charges may apply on delivery and are payable by the buyer.' },
  ur: { shop: 'خریداری', cart: 'ٹوکری', checkout: 'آرڈر مکمل کریں', country: 'ملک', currency: 'کرنسی', shippingTo: 'ترسیل برائے', total: 'کل رقم', placeOrder: 'آرڈر کریں', detected: 'خودکار شناخت', manual: 'آپ کا انتخاب', unsupported: 'ہم ابھی اس ملک میں ترسیل نہیں کرتے — واٹس ایپ پر قیمت معلوم کریں۔', customs: 'کسٹم/درآمدی اخراجات ترسیل پر لاگو ہو سکتے ہیں اور خریدار کے ذمے ہوں گے۔' },
};
export const t = (lang: LanguageCode, key: string): string => STRINGS[lang]?.[key] || STRINGS.en[key] || key;
