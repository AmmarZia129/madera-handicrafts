import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTotals, discountOf, findCoupon, shippingOf, subtotalOf } from '../lib/pricing.ts';

const SHIP = { shippingFlat: 350, freeShippingThreshold: 15000 };

test('subtotal multiplies price by qty and ignores invalid lines', () => {
  assert.equal(subtotalOf([{ unitPrice: 4850, qty: 2 }, { unitPrice: 1850, qty: 1 }]), 11550);
  assert.equal(subtotalOf([{ unitPrice: -5, qty: 3 }, { unitPrice: 100, qty: 0 }]), 0);
});

test('MADERA10 sample coupon: 10% off above Rs 2,000 minimum', () => {
  const coupon = findCoupon('madera10');
  assert.ok(coupon);
  assert.equal(discountOf(10000, coupon), 1000);
  assert.equal(discountOf(1999, coupon), 0); // below minimum
  assert.equal(findCoupon('NOPE'), null);
  assert.equal(findCoupon(''), null);
});

test('discount never exceeds subtotal', () => {
  assert.equal(discountOf(500, { code: 'X', type: 'fixed', value: 9999, active: true }), 500);
});

test('shipping: flat rate, free above threshold, zero for empty cart', () => {
  assert.equal(shippingOf(5000, SHIP.shippingFlat, SHIP.freeShippingThreshold), 350);
  assert.equal(shippingOf(15000, SHIP.shippingFlat, SHIP.freeShippingThreshold), 0);
  assert.equal(shippingOf(0, SHIP.shippingFlat, SHIP.freeShippingThreshold), 0);
});

test('full totals with coupon + shipping (server recomputation shape)', () => {
  const totals = computeTotals(
    [{ unitPrice: 4850, qty: 2 }, { unitPrice: 1850, qty: 1 }],
    { couponCode: 'MADERA10', ...SHIP },
  );
  assert.deepEqual(totals, { subtotal: 11550, discount: 1155, shipping: 350, total: 10745, couponApplied: true });
});

test('free shipping applies after discount threshold check', () => {
  const totals = computeTotals([{ unitPrice: 20000, qty: 1 }], { couponCode: null, ...SHIP });
  assert.deepEqual(totals, { subtotal: 20000, discount: 0, shipping: 0, total: 20000, couponApplied: false });
});
