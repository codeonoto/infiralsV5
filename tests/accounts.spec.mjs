// Run against a local server with accounts enabled: node --test tests/accounts.spec.mjs
import test from "node:test";
import assert from "node:assert/strict";
const base = process.env.ACCOUNTS_TEST_URL || "http://localhost:3001";

test("anonymous visitors cannot access account data", async () => {
  const response = await fetch(`${base}/account`, { redirect: "manual" });
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location"), base).pathname, "/auth");
  assert.match(response.headers.get("cache-control"), /no-store/);
});
test("forged session cookie cannot unlock an account", async () => {
  const response = await fetch(`${base}/account`, { redirect: "manual", headers: { Cookie: "sb-uvyolagblkpfmagfxskg-auth-token=forged" } });
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location"), base).pathname, "/auth");
});
test("missing callback code and external destination are rejected", async () => {
  for (const query of ["next=https://example.com", "returnTo=https://example.com", "code=p6-invalid&returnTo=%2F%2Fevil.invalid"]) {
    const response = await fetch(`${base}/auth/callback?${query}`, { redirect: "manual", headers: { "X-Forwarded-Host": "evil.invalid" } });
    assert.equal(response.status, 307);
    const destination = new URL(response.headers.get("location"), base);
    assert.equal(destination.origin, new URL(base).origin);
    assert.equal(destination.pathname, "/auth");
    assert.equal(destination.searchParams.get("error"), "callback");
    assert.match(response.headers.get("cache-control"), /no-store/);
  }
});
test("auth interface provides password, email code, and social methods", async () => {
  const response = await fetch(`${base}/auth`);
  assert.equal(response.status, 200);
  const html = await response.text();
  for (const label of ["Continue with Google", "Continue with Discord", "Email code", "Forgot your password?"]) assert.ok(html.includes(label));
  assert.ok(!html.includes("service_role"));
});
