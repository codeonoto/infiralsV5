import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const path = specifier.slice(2);
      const extension = path.endsWith('.mjs') ? '' : '.ts';
      return nextResolve(new URL(`../src/${path}${extension}`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { POST } = await import('../src/app/api/notifications/[action]/route.ts');
const siteOrigin = 'https://infirals.in';

function request(action, body, options = {}) {
  const nextUrl = new URL(`http://localhost:3100/api/notifications/${action}${options.query ?? ''}`);
  const headers = { host: 'infirals.in', 'Content-Type': 'application/json', ...options.headers };
  return POST(Object.assign(new Request(nextUrl, { method: 'POST', headers, body }), { nextUrl }), {
    params: Promise.resolve({ action }),
  });
}

test('the public proxy forwards adult declarations and rejects other signups before forwarding', async t => {
  const headers = { origin: siteOrigin, 'sec-fetch-site': 'same-origin' };
  const forward = t.mock.method(globalThis, 'fetch', async (_url, init) => {
    assert.equal(init.headers.get('origin'), siteOrigin);
    assert.deepEqual(JSON.parse(init.body), { adult: true });
    return Response.json({ status: 'pending' });
  });

  for (const declaration of [{}, { adult: false }, { adult: 'true' }]) {
    assert.equal((await request('subscribe', JSON.stringify(declaration), { headers })).status, 403);
  }
  assert.equal((await request('subscribe', '{', { headers })).status, 400);
  assert.equal((await request('subscribe', '{"adult":true}', { headers: { origin: 'https://elsewhere.example' } })).status, 403);
  assert.equal(forward.mock.callCount(), 0);
  assert.equal((await request('subscribe', '{"adult":true}', { headers })).status, 200);
  assert.equal(forward.mock.callCount(), 1);
});

test('mail clients can still unsubscribe without an age declaration or Origin', async t => {
  const forward = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url.searchParams.get('token'), 'test-token');
    assert.equal(init.headers.get('origin'), null);
    return Response.json({ status: 'unsubscribed' });
  });

  const response = await request('unsubscribe', 'List-Unsubscribe=One-Click', { query: '?token=test-token' });
  assert.equal(response.status, 200);
  assert.equal(forward.mock.callCount(), 1);
});
