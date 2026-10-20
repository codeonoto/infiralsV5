import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaDeliveryAllowed } from '../src/lib/member-profile/media-policy.mjs';

test('Real media requires exact explicit enable; absent and malformed values remain closed', () => {
  for (const value of [undefined, '', 'false', 'TRUE', '1', true]) assert.equal(mediaDeliveryAllowed(false, value), false);
  assert.equal(mediaDeliveryAllowed(false, 'true'), true);
  assert.equal(mediaDeliveryAllowed(true, undefined), true);
});
