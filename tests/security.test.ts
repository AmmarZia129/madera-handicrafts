import { test } from 'node:test';
import assert from 'node:assert/strict';
import { httpUrl, isEmail, bounded } from '../lib/validation.ts';
test('reference links http/https only', () => {
  assert.equal(httpUrl('javascript:alert(1)'), null);
  assert.equal(httpUrl('data:text/html,x'), null);
  assert.ok(httpUrl('https://example.com/a'));
  assert.ok(httpUrl('http://example.com'));
});
test('email validation', () => { assert.ok(isEmail('a@b.co')); assert.equal(isEmail('nope'), false); });
test('bounded trims and caps', () => { assert.equal(bounded('  abcdef ', 3), 'abc'); });
