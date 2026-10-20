import test from 'node:test';
import assert from 'node:assert/strict';
import { profileDesignAvailable } from '../src/lib/dev/profile-design-access.mjs';
test('Design fixture requires explicit localhost preview configuration outside development', () => {
  const preview = { NODE_ENV: 'production', MEMBER_PROFILE_DESIGN_PREVIEW_ENABLED: 'true', MEMBER_PROFILE_ORIGIN: 'http://localhost:3001' };
  for (const host of ['localhost:3001', '127.0.0.1:3001', '[::1]:3001']) assert.equal(profileDesignAvailable(host, preview), true);
  for (const host of [null, 'infirals.in', 'localhost.evil.invalid', 'https://localhost:3001']) assert.equal(profileDesignAvailable(host, preview), false);
  for (const override of [{ MEMBER_PROFILE_DESIGN_PREVIEW_ENABLED: undefined }, { MEMBER_PROFILE_DESIGN_PREVIEW_ENABLED: 'false' }, { MEMBER_PROFILE_ORIGIN: 'https://infirals.in' }, { VERCEL: '1' }, { CF_PAGES: '1' }]) assert.equal(profileDesignAvailable('localhost:3001', { ...preview, ...override }), false);
  assert.equal(profileDesignAvailable('localhost:3001', { NODE_ENV: 'development' }), true);
});
