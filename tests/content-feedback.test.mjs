import test from "node:test";
import assert from "node:assert/strict";
import { createFeedbackHandler } from "../src/lib/content/feedback-handler.mjs";
import { mintGuest, validGuest, guestLifetime } from "../src/lib/content/feedback-identity.mjs";

const origin = "http://127.0.0.1:3001", secret = "test-only-".repeat(8), article = "G-MC-01";
function setup() {
  const rows = new Map();
  const store = { read: async (id, voter) => rows.get(id + voter) ?? null, save: async (id, voter, value) => { if (value === null) rows.delete(id + voter); else rows.set(id + voter, value); return value; } };
  return { rows, store, handle: createFeedbackHandler({ store, origin, secret, eligible: id => id === article || id === "G-CR-01" }) };
}
const get = (cookie, id = article, headers = {}) => new Request(origin + "/api/content-feedback/" + id, { headers: { ...(cookie ? { cookie } : {}), ...headers } });
const put = (cookie, token, answer, headers = {}, id = article, extra = {}) => new Request(origin + "/api/content-feedback/" + id, { method: "PUT", headers: { origin, cookie, "content-type": "application/json", ...headers }, body: JSON.stringify({ answer, csrfToken: token, ...extra }) });
async function identity(handle) { const response = await handle(get(), article); assert.equal(response.status, 200); const data = await response.json(); return { cookie: response.headers.get("set-cookie").split(";")[0], token: data.csrfToken }; }

test("guest identity rejects tampering, expiration, future dates and wrong keys", () => {
  const now = 1792494000000, cookie = mintGuest(secret, now);
  assert.equal(validGuest(cookie, secret, now), true);
  assert.equal(validGuest(cookie + "x", secret, now), false);
  assert.equal(validGuest(cookie, "different".repeat(8), now), false);
  assert.equal(validGuest(cookie, secret, now + guestLifetime * 1000), false);
  assert.equal(validGuest(cookie, secret, now - 1000), false);
});
test("anonymous answer survives reads; repeated yes is one row; change and remove work", async () => {
  const { handle, rows } = setup(), { cookie, token } = await identity(handle);
  for (const answer of ["yes", "yes", "no"]) {
    const response = await handle(put(cookie, token, answer), article);
    assert.equal(response.status, 200); assert.deepEqual(await response.json(), { answer });
    assert.equal(rows.size, 1);
    const read = await handle(get(cookie), article);
    assert.deepEqual(await read.json(), { answer, csrfToken: token });
    assert.match(read.headers.get("cache-control"), /no-store/);
  }
  assert.deepEqual(await (await handle(put(cookie, token, null), article)).json(), { answer: null });
  assert.equal(rows.size, 0);
});
test("browser identities and article-bound tokens are isolated", async () => {
  const { handle, rows } = setup(), first = await identity(handle), second = await identity(handle);
  await handle(put(first.cookie, first.token, "yes"), article);
  assert.equal((await (await handle(get(second.cookie), article)).json()).answer, null);
  assert.equal((await handle(put(second.cookie, first.token, "yes"), article)).status, 403);
  assert.equal((await handle(put(first.cookie, first.token, "yes", {}, "G-CR-01"), "G-CR-01")).status, 403);
  assert.equal(rows.size, 1);
});
test("private articles are denied before creating a cookie or touching storage", async () => {
  let calls = 0;
  const handle = createFeedbackHandler({ origin, secret, eligible: () => false, store: { read: () => { calls++; }, save: () => { calls++; } } });
  const response = await handle(get(), "PRIVATE");
  assert.equal(response.status, 404); assert.equal(response.headers.get("set-cookie"), null); assert.equal(calls, 0);
});
test("cross-origin requests, missing identity, duplicate cookies and client identities are rejected", async () => {
  const { handle, rows } = setup(), { cookie, token } = await identity(handle);
  for (const headers of [{ origin: "https://evil.example" }, { "sec-fetch-site": "cross-site" }, { origin: "" }]) {
    assert.equal((await handle(put(cookie, token, "yes", headers), article)).status, 403);
  }
  assert.equal((await handle(put("", token, "yes"), article)).status, 409);
  assert.equal((await handle(put(cookie + "; " + cookie, token, "yes"), article)).status, 409);
  assert.equal((await handle(put(cookie, token, "yes", {}, article, { voter: "forged" }), article)).status, 400);
  assert.equal(rows.size, 0);
});
test("malformed or oversized inputs fail without a write", async () => {
  const { handle, rows } = setup(), { cookie, token } = await identity(handle);
  assert.equal((await handle(put(cookie, token, "yes", { "content-type": "text/plain" }), article)).status, 415);
  assert.equal((await handle(put(cookie, token, "invalid"), article)).status, 400);
  assert.equal((await handle(put(cookie, "x".repeat(2048), "yes"), article)).status, 413);
  const malformed = new Request(origin, { method: "PUT", headers: { origin, cookie, "content-type": "application/json" }, body: "{" });
  assert.equal((await handle(malformed, article)).status, 400); assert.equal(rows.size, 0);
});
test("database errors never acknowledge a vote or leak internal details", async () => {
  const { store } = setup();
  const handle = createFeedbackHandler({ store, origin, secret, eligible: () => true });
  const { cookie, token } = await identity(handle);
  store.save = async () => { throw new Error("postgresql://private-password@private-host"); };
  const response = await handle(put(cookie, token, "yes"), article);
  assert.equal(response.status, 503); assert.doesNotMatch(await response.text(), /private-password|private-host/);
  store.save = async () => { throw new Error("feedback_rate_limited"); };
  const limited = await handle(put(cookie, token, "yes"), article);
  assert.equal(limited.status, 429); assert.equal(limited.headers.get("retry-after"), "60");
});
test("secure cookie and disabled configuration fail safely", async () => {
  const { store } = setup();
  const handle = createFeedbackHandler({ store, origin: "https://infirals.com", secret, eligible: () => true });
  const response = await handle(new Request("https://infirals.com/api/content-feedback/" + article), article);
  assert.match(response.headers.get("set-cookie"), /^__Host-infirals_article_guest=.*; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
  const disabled = createFeedbackHandler({ store: null, origin, secret, eligible: () => true });
  assert.equal((await disabled(get(), article)).status, 503);
});
