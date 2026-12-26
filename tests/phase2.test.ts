import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateScreenshot, reviewEligible, toggleWishlist, validRating, SCREENSHOT_MAX_BYTES } from '../lib/phase2.ts';
test('screenshot images only, size limited', () => {
  assert.equal(validateScreenshot('image/png', 1000), null);
  assert.match(validateScreenshot('application/pdf', 1000)!, /Only PNG/);
  assert.match(validateScreenshot('image/jpeg', SCREENSHOT_MAX_BYTES + 1)!, /5 MB/);
});
test('reviews only delivered order items', () => {
  assert.equal(reviewEligible('Delivered', ['a','b'], 'a'), true);
  assert.equal(reviewEligible('Shipped', ['a'], 'a'), false);
  assert.equal(reviewEligible('Delivered', ['a'], 'z'), false);
  assert.equal(validRating(5), true); assert.equal(validRating(6), false); assert.equal(validRating(2.5), false);
});
test('wishlist toggle', () => {
  assert.deepEqual(toggleWishlist([], 'a'), ['a']);
  assert.deepEqual(toggleWishlist(['a','b'], 'a'), ['b']);
});
