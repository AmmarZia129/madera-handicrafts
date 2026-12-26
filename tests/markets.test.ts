import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MARKET_CONFIG as cfg, buildSnapshot, convertFromPkrMinor, convertToPkrMinor,
  eligiblePaymentMethods, formatMinor, marketAnalytics, marketForCountry, resolvePreference,
  roundToStep, searchCountries, shippingAvailable, shippingOptions, unitPriceMinor,
  validIntlPhone, validPostal,
} from '../lib/markets.ts';

test('auto detection: geo country selects market+currency, missing geo defaults PK', () => {
  assert.deepEqual(resolvePreference(cfg, { detectedCountry: 'US' }),
    { country: 'US', manual: false, detectedCountry: 'US', currency: 'USD', language: 'en' });
  assert.equal(resolvePreference(cfg, { detectedCountry: null }).country, 'PK');
  assert.equal(resolvePreference(cfg, { detectedCountry: 'XX' }).country, 'PK'); // VPN/garbage
  assert.equal(resolvePreference(cfg, { detectedCountry: 'DE' }).currency, 'EUR');
});

test('manual override wins over detection and is remembered shape', () => {
  const p = resolvePreference(cfg, { detectedCountry: 'US', manual: { country: 'GB', currency: 'EUR', language: 'ur', manual: true } });
  assert.equal(p.country, 'GB'); assert.equal(p.currency, 'EUR'); assert.equal(p.language, 'ur'); assert.equal(p.manual, true);
});

test('currency conversion integer minor units + rounding rules', () => {
  // Rs 27,850 at sample 278.50 PKR/USD = $100.00 exactly
  assert.equal(convertFromPkrMinor(2_785_000, 'USD', cfg), 10_000);
  assert.equal(convertToPkrMinor(10_000, 'USD', cfg), 2_785_000);
  assert.equal(roundToStep(10_049, 100), 10_000);
  assert.equal(roundToStep(10_050, 100), 10_100);
  assert.ok(Number.isInteger(convertFromPkrMinor(123_456, 'GBP', cfg)));
  assert.match(formatMinor(10_000, 'USD'), /\$100/);
});

test('fixed market price overrides conversion; adjustment applies otherwise', () => {
  const us = marketForCountry(cfg, 'US')!;
  const withFixed = { ...cfg, fixedPrices: { 'us:board': 4999 } };
  assert.equal(unitPriceMinor({ slug: 'board', pricePkrMajor: 99999 }, us, 'USD', withFixed), 4999);
  const adjusted = { ...us, priceAdjustmentBps: 1000 }; // +10%
  const base = unitPriceMinor({ slug: 'x', pricePkrMajor: 27850 }, us, 'USD', cfg);
  assert.ok(unitPriceMinor({ slug: 'x', pricePkrMajor: 27850 }, adjusted, 'USD', cfg) > base);
});

test('shipping: PK flat+free threshold, intl weight, unsupported blocked', () => {
  assert.equal(shippingOptions(cfg, 'PK', 1000, 500_000)[0].minorPkr, 35_000);
  assert.equal(shippingOptions(cfg, 'PK', 1000, 1_500_000)[0].minorPkr, 0);
  const us = shippingOptions(cfg, 'US', 2000, 1_000_000);
  assert.equal(us.find((o) => o.service === 'standard')!.minorPkr, 450_000 + 360_000);
  assert.ok(us[0].customsNote.includes('Customs'));
  assert.deepEqual(shippingOptions(cfg, 'IN', 1000, 100_000), []);
  assert.equal(shippingAvailable(cfg, 'IN'), false);
  assert.equal(shippingAvailable(cfg, 'AE'), true);
});

test('payment eligibility: PK local only, intl none until Payoneer/nsave activated, Binance never', () => {
  assert.deepEqual(eligiblePaymentMethods(cfg, 'PK', 100_000).map((m) => m.id),
    ['easypaisa', 'sadapay', 'bank_transfer', 'cod']);
  assert.deepEqual(eligiblePaymentMethods(cfg, 'US', 100_000), []); // inactive intl methods hidden
  const activated = JSON.parse(JSON.stringify(cfg));
  activated.paymentMethods.find((m: { id: string }) => m.id === 'payoneer').active = true;
  assert.deepEqual(eligiblePaymentMethods(activated, 'US', 100_000).map((m) => m.id), ['payoneer']);
  assert.ok(!eligiblePaymentMethods(activated, 'PK', 100_000).some((m) => m.id === 'binance'));
  // min/max bounds
  const bounded = JSON.parse(JSON.stringify(cfg));
  bounded.paymentMethods[0].maxMinorPkr = 50_000;
  assert.ok(!eligiblePaymentMethods(bounded, 'PK', 100_000).some((m) => m.id === 'easypaisa'));
});

test('snapshot immutable shape: display vs payment currency, packaging, sample flag', () => {
  const us = marketForCountry(cfg, 'US')!;
  const ship = shippingOptions(cfg, 'US', 1000, 2_785_000)[0];
  const snap = buildSnapshot({
    config: cfg, market: us, shippingCountry: 'US', displayCurrency: 'EUR', paymentCurrency: 'USD',
    items: [{ slug: 'board', pricePkrMajor: 27850, qty: 1 }], couponDiscountMinorPkr: 0,
    shipping: ship, language: 'en',
  });
  assert.equal(snap.displayCurrency, 'EUR'); assert.equal(snap.paymentCurrency, 'USD');
  assert.equal(snap.packagingMinorPkr, 150_000);
  assert.equal(snap.totalMinorPkr, snap.subtotalMinorPkr + snap.packagingMinorPkr + snap.shippingMinorPkr);
  assert.equal(snap.rateIsSample, true);
  assert.ok(snap.totalMinorPayment > 0 && snap.totalMinorDisplay > 0);
  // historical preservation: snapshot values do not change when rates change later
  const later = JSON.parse(JSON.stringify(cfg));
  later.rates.find((r: { currency: string }) => r.currency === 'USD').microPkrPerUnit = 999_000_000;
  assert.notEqual(convertFromPkrMinor(snap.totalMinorPkr, 'USD', later), snap.totalMinorPayment);
});

test('cart preservation on country switch is structural: preference change touches no cart data', () => {
  const cart = [{ productId: '1', qty: 2, price: 4850 }];
  const before = JSON.stringify(cart);
  resolvePreference(cfg, { manual: { country: 'US', manual: true } });
  assert.equal(JSON.stringify(cart), before);
});

test('postal + phone validation per country', () => {
  assert.equal(validPostal('PK', '54000'), true); assert.equal(validPostal('PK', '5400'), false);
  assert.equal(validPostal('US', '90210'), true); assert.equal(validPostal('GB', 'SW1A 1AA'), true);
  assert.equal(validPostal('AE', ''), true); // no strict format
  assert.equal(validIntlPhone('+92 344 1940911'), true); assert.equal(validIntlPhone('123'), false);
});

test('country search + analytics conversion without mixing currencies', () => {
  assert.ok(searchCountries('united').length >= 2);
  const us = marketForCountry(cfg, 'US')!;
  const snap = buildSnapshot({
    config: cfg, market: us, shippingCountry: 'US', displayCurrency: 'USD', paymentCurrency: 'USD',
    items: [{ slug: 'b', pricePkrMajor: 27850, qty: 1 }], couponDiscountMinorPkr: 0,
    shipping: shippingOptions(cfg, 'US', 1000, 0)[0], language: 'en',
  });
  const a = marketAnalytics([
    { snapshot: snap, totalPkrMajor: 0, status: 'Delivered', paymentStatus: 'Paid', utm: { utm_source: 'tiktok', utm_campaign: 'launch' }, items: [{ name: 'Board', qty: 1 }] },
    { snapshot: null, totalPkrMajor: 5000, status: 'Placed', paymentStatus: 'Pending', utm: {}, items: [{ name: 'Board', qty: 2 }] },
  ], cfg);
  assert.equal(a.byCountry.find((g) => g.key === 'US')!.conversionRate, 1);
  assert.ok(a.byCountry.find((g) => g.key === 'US')!.currencies.USD > 0);
  assert.equal(a.byCampaign.find((g) => g.key === 'launch')!.orders, 1);
  assert.equal(a.byProduct[0].units, 3);
});
