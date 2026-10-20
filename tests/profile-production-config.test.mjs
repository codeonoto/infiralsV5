import test from 'node:test';
import assert from 'node:assert/strict';
import {rootCertificates} from 'node:tls';
import {mkdtempSync, writeFileSync, rmSync, rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {profileDatabaseTLS} from '../src/lib/member-profile/database-tls.mjs';
import {authorizationURL, connectionRedirect} from '../src/lib/member-profile/connection-providers.mjs';

test('hosted database CA keeps certificate verification and accepts multiline environment transport', () => {
  const ca = rootCertificates[0];
  assert.deepEqual(profileDatabaseTLS({MEMBER_PROFILE_DATABASE_CA_PEM: ca}), {ca, rejectUnauthorized: true});
  assert.deepEqual(profileDatabaseTLS({MEMBER_PROFILE_DATABASE_CA_PEM: ca.replaceAll('\n', '\\n'), MEMBER_PROFILE_DATABASE_CA_FILE: 'missing-file'}), {ca, rejectUnauthorized: true});
  assert.throws(() => profileDatabaseTLS({}), /CA is required/);
  assert.throws(() => profileDatabaseTLS({MEMBER_PROFILE_DATABASE_CA_FILE: 'missing-file'}));
});

test('existing local CA file remains supported', () => {
  const directory = mkdtempSync(join(tmpdir(), 'infirals-ca-'));
  try {
    const path = join(directory, 'ca.pem');
    writeFileSync(path, rootCertificates[0]);
    assert.deepEqual(profileDatabaseTLS({MEMBER_PROFILE_DATABASE_CA_FILE: path}), {ca: rootCertificates[0], rejectUnauthorized: true});
  } finally { rmSync(join(directory, 'ca.pem')); rmdirSync(directory); }
});

test('every configured production provider uses the exact HTTPS callback and Steam realm', () => {
  for (const provider of ['youtube', 'github', 'twitch', 'kick', 'instagram', 'spotify', 'steam']) {
    const origin = 'https://infirals.in';
    const redirect = `${origin}/api/member-profile/connections/${provider}/callback`;
    const key = `PROFILE_CONNECT_${provider.toUpperCase()}`;
    const env = {[key + '_CLIENT_ID']: 'test-client', [key + '_CLIENT_SECRET']: 'test-secret', PROFILE_CONNECT_INSTAGRAM_OAUTH_ENABLED:'true'};
    assert.equal(connectionRedirect(provider, origin, env), redirect);
    const url = new URL(authorizationURL(provider, redirect, 'test-state', 'test-verifier', env));
    if (provider === 'steam') {
      assert.equal(url.searchParams.get('openid.realm'), origin + '/');
      assert.equal(new URL(url.searchParams.get('openid.return_to')).origin, origin);
    } else {
      assert.equal(url.searchParams.get('redirect_uri'), redirect);
      assert.equal(url.searchParams.has('client_secret'), false);
    }
  }
  assert.throws(() => connectionRedirect('instagram', 'https://infirals.in', {PROFILE_CONNECT_INSTAGRAM_REDIRECT_URI: 'https://old-tunnel.example/api/member-profile/connections/instagram/callback'}), {code: 'PROVIDER_UNAVAILABLE'});
});
