import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker, { maskEmail } from '../workers/notifications/worker.mjs';

function fixture(t, options = {}) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../workers/notifications/schema.sql', import.meta.url), 'utf8'));
  const prepare = sql => {
    let params = [];
    const statement = sqlite.prepare(sql);
    return { bind(...values) { params = values; return this; }, async first() { return statement.get(...params) || null; }, async run() { return statement.run(...params); } };
  };
  const env = { DB: { prepare, async batch(items) { sqlite.exec('BEGIN'); try { const results = []; for (const item of items) results.push(await item.run()); sqlite.exec('COMMIT'); return results; } catch (error) { sqlite.exec('ROLLBACK'); throw error; } } }, SITE_URL: 'https://infirals.in', TURNSTILE_SITE_KEY: 'test-public-key', TURNSTILE_SECRET: 'test-secret', RESEND_API_KEY: options.noKey ? '' : 'test-provider-key' };
  const sent = [], used = new Set();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (url.includes('siteverify')) {
      const data = JSON.parse(init.body);
      const success = data.response !== 'invalid' && !used.has(data.response);
      used.add(data.response);
      return Response.json({ success, action: options.badAction ? 'other' : 'notify', hostname: options.badHostname ? 'other.example' : 'infirals.in' });
    }
    assert.equal(url, 'https://api.resend.com/emails');
    assert.match(init.headers['Idempotency-Key'], /^infirals-confirm-/);
    if (options.mailFailure) return Response.json({ error: 'private provider failure' }, { status: 403 });
    sent.push(JSON.parse(init.body));
    return Response.json({ id: `email-${sent.length}` });
  };
  t.after(() => { globalThis.fetch = originalFetch; sqlite.close(); });
  const request = async (action, body, cookie, method = 'POST', origin = 'https://infirals.in') => {
    const headers = { origin, 'content-type': 'application/json' };
    if (cookie) headers.cookie = cookie;
    const r = await worker.fetch(new Request(`https://notifications.infirals.in/api/notifications/${action}`, { method, headers, ...(method === 'GET' || method === 'DELETE' ? {} : { body: JSON.stringify(body) }) }), env);
    return { response: r, data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] };
  };
  const signup = (overrides = {}) => request('subscribe', { email: 'launchtester@example.com', adult: true, consent: true, turnstileToken: crypto.randomUUID(), remember: true, ...overrides });
  const confirmation = () => sent.at(-1).html.match(/\/notifications\/confirm\?token=([a-f0-9]{64})/)[1];
  const unsubscribe = () => sent.at(-1).html.match(/\/notifications\/unsubscribe\?token=([a-f0-9]{64})/)[1];
  return { sqlite, env, sent, request, signup, confirmation, unsubscribe };
}

test('email masking preserves the requested edges without exposing short local parts', () => {
  assert.equal(maskEmail('abcdefghij@example.com'), 'abc****hij@example.com');
  assert.equal(maskEmail('abc@example.com'), 'ab***@example.com');
  assert.equal(maskEmail('a@example.com'), '***@example.com');
});

test('signup, confirmation, remembered status and one-click unsubscribe use actual SQL', async t => {
  const f = fixture(t);
  const pending = await f.signup();
  assert.equal(pending.response.status, 200);
  assert.equal(pending.data.status, 'pending');
  assert.equal(f.sent.length, 1);
  assert.match(pending.response.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  assert.ok(!pending.response.headers.get('set-cookie').includes('@'));
  assert.equal((await f.request('status', null, pending.cookie, 'GET')).data.status, 'pending');
  const confirmed = await f.request('confirm', { token: f.confirmation(), remember: true });
  assert.equal(confirmed.data.status, 'confirmed');
  assert.equal((await f.request('status', null, confirmed.cookie, 'GET')).data.status, 'confirmed');
  assert.equal(f.sqlite.prepare('SELECT status FROM subscribers').get().status, 'confirmed');
  const replay = await f.request('confirm', { token: f.confirmation(), remember: true });
  assert.equal(replay.response.status, 400);
  const oneClick = () => worker.fetch(new Request(`https://notifications.infirals.in/api/notifications/unsubscribe?token=${f.unsubscribe()}`, { method: 'POST', body: 'List-Unsubscribe=One-Click' }), f.env);
  assert.equal((await oneClick()).status, 200);
  assert.equal((await oneClick()).status, 200);
  assert.equal(f.sqlite.prepare('SELECT status FROM subscribers').get().status, 'unsubscribed');
  assert.equal((await f.request('status', null, confirmed.cookie, 'GET')).data.status, 'none');
});

test('invalid consent, cross-site requests, bad actions and missing credentials fail closed', async t => {
  const f = fixture(t, { noKey: true });
  assert.equal((await f.signup()).response.status, 503);
  assert.equal((await f.request('subscribe', {}, null, 'POST', 'https://evil.example')).response.status, 403);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS count FROM subscribers').get().count, 0);
  assert.equal(f.sent.length, 0);
});

test('consent and security token validation happen before subscriber writes', async t => {
  const f = fixture(t, { badAction: true });
  assert.equal((await f.signup({ consent: false })).response.status, 400);
  assert.equal((await f.signup({ email: 'broken' })).response.status, 400);
  assert.equal((await f.signup()).response.status, 403);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS count FROM subscribers').get().count, 0);
});

test('the Worker rejects absent or non-adult declarations before saving or sending', async t => {
  const f = fixture(t);
  for (const adult of [undefined, false, "true"]) {
    assert.equal((await f.signup({ adult })).response.status, 403);
  }
  assert.equal(f.sqlite.prepare('SELECT count(*) AS count FROM subscribers').get().count, 0);
  assert.equal(f.sent.length, 0);
});

test('resending does not relabel an existing confirmed subscriber as age-declared', async t => {
  const f = fixture(t);
  assert.equal((await f.signup()).response.status, 200);
  assert.equal((await f.request('confirm', { token: f.confirmation() })).response.status, 200);
  f.sqlite.exec("UPDATE subscribers SET consent_version='launch-updates-2026-10-10',last_send=0");
  assert.equal((await f.signup()).response.status, 200);
  assert.equal(f.sqlite.prepare('SELECT consent_version FROM subscribers').get().consent_version, 'launch-updates-2026-10-10');
});

test('duplicate and replayed requests cannot send repeated mail', async t => {
  const f = fixture(t);
  const turnstileToken = 'single-use-test-token';
  assert.equal((await f.signup({ turnstileToken })).response.status, 200);
  assert.equal((await f.signup({ turnstileToken })).response.status, 403);
  assert.equal((await f.signup()).response.status, 429);
  assert.equal(f.sent.length, 1);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS count FROM subscribers').get().count, 1);
});

test('expired confirmation links and guessed tokens do not confirm subscribers', async t => {
  const f = fixture(t);
  await f.signup();
  f.sqlite.prepare('UPDATE subscribers SET confirm_expires=1').run();
  assert.equal((await f.request('confirm', { token: f.confirmation() })).response.status, 400);
  assert.equal((await f.request('unsubscribe', { token: '0'.repeat(64) })).response.status, 400);
  assert.equal(f.sqlite.prepare('SELECT status FROM subscribers').get().status, 'pending');
});

test('provider failures never report a saved signup or expose secrets', async t => {
  const f = fixture(t, { mailFailure: true });
  const result = await f.signup();
  assert.equal(result.response.status, 503);
  assert.equal(result.cookie, undefined);
  assert.ok(!JSON.stringify(result.data).includes('test-provider-key'));
  assert.ok(!JSON.stringify(result.data).includes('private provider failure'));
});

test('browser forgetting preserves the subscription and respects no-remember consent', async t => {
  const f = fixture(t);
  const result = await f.signup({ remember: false });
  assert.match(result.response.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS count FROM browser_sessions').get().count, 0);
  const confirmed = await f.request('confirm', { token: f.confirmation(), remember: true });
  const forgotten = await f.request('session', null, confirmed.cookie, 'DELETE');
  assert.match(forgotten.response.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS count FROM browser_sessions').get().count, 0);
  assert.equal(f.sqlite.prepare('SELECT status FROM subscribers').get().status, 'confirmed');
});

test('the daily free-tier sending budget is enforced atomically', async t => {
  const f = fixture(t);
  f.sqlite.prepare('INSERT INTO send_budget(day,count) VALUES(?,80)').run(new Date().toISOString().slice(0,10));
  assert.equal((await f.signup()).response.status, 429);
  assert.equal(f.sent.length, 0);
});

test('resending does not invalidate older unsubscribe links', async t => {
  const f = fixture(t);
  await f.signup();
  const firstUnsubscribe = f.unsubscribe();
  f.sqlite.prepare('UPDATE subscribers SET last_send=last_send-120').run();
  await f.signup();
  assert.equal(f.sent.length, 2);
  assert.equal((await f.request('unsubscribe', { token: firstUnsubscribe })).response.status, 200);
  assert.equal(f.sqlite.prepare('SELECT status FROM subscribers').get().status, 'unsubscribed');
});
