import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canTransitionOrder, canTransitionPayment, initialPaymentStatus, makeOrderNumber, nextOrderStatus,
} from '../lib/order-status.ts';

test('order flow advances one step at a time, no skipping', () => {
  assert.equal(nextOrderStatus('Placed'), 'Confirmed');
  assert.equal(nextOrderStatus('Delivered'), null);
  assert.equal(canTransitionOrder('Placed', 'Confirmed'), true);
  assert.equal(canTransitionOrder('Placed', 'Shipped'), false); // skip not allowed
  assert.equal(canTransitionOrder('Shipped', 'Packed'), false); // no going backwards
  assert.equal(canTransitionOrder('Delivered', 'Placed'), false);
});

test('cancellation only early in the flow', () => {
  assert.equal(canTransitionOrder('Placed', 'Cancelled'), true);
  assert.equal(canTransitionOrder('Confirmed', 'Cancelled'), true);
  assert.equal(canTransitionOrder('In production', 'Cancelled'), false);
  assert.equal(canTransitionOrder('Cancelled', 'Placed'), false);
});

test('payment flow: Pending -> Under review -> Paid -> Refunded', () => {
  assert.equal(canTransitionPayment('Pending', 'Under review'), true);
  assert.equal(canTransitionPayment('Under review', 'Paid'), true);
  assert.equal(canTransitionPayment('Paid', 'Refunded'), true);
  assert.equal(canTransitionPayment('Pending', 'Refunded'), false);
  assert.equal(canTransitionPayment('Refunded', 'Paid'), false);
});

test('a transaction reference NEVER auto-marks payment Paid', () => {
  assert.equal(initialPaymentStatus('easypaisa', 'TID123456'), 'Under review');
  assert.equal(initialPaymentStatus('sadapay', '  '), 'Pending');
  assert.equal(initialPaymentStatus('bank_transfer', null), 'Pending');
  assert.equal(initialPaymentStatus('cod', 'anything'), 'Pending');
});

test('order numbers look like MD-xxxxx', () => {
  assert.match(makeOrderNumber(12345), /^MD-12345$/);
  assert.match(makeOrderNumber(), /^MD-\d{5}$/);
});
