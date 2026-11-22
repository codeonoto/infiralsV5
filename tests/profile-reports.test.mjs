import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    const path = specifier.slice(2);
    return nextResolve(new URL(`../src/${path}${path.endsWith(".mjs") ? "" : ".ts"}`, import.meta.url).href, context);
  },
});

const { POST } = await import("../src/app/api/profile-reports/route.ts");
const report = {
  username: "example_gamer",
  fullName: "Sample Reporter",
  email: "reporter@example.test",
  reason: "Impersonation",
  details: 'Profile uses my photo. <img src=x onerror="test">',
  requestId: "995ab6c7-44d9-44bc-8025-cea2580e0103",
  token: "test-captcha",
};

function request(input = report, headers = {}) {
  return new Request("http://localhost:3101/api/profile-reports", {
    method: "POST",
    headers: { host: "infirals.in", origin: "https://infirals.in", "content-type": "application/json", ...headers },
    body: JSON.stringify(input),
  });
}

function service(t, { check = {}, sendStatus = 200 } = {}) {
  for (const name of ["TURNSTILE_SECRET_KEY", "RESEND_API_KEY"]) {
    const old = process.env[name];
    process.env[name] = "fixture-key";
    t.after(() => old === undefined ? delete process.env[name] : process.env[name] = old);
  }
  const sent = [];
  const fetcher = t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      return Response.json({ success: true, action: "profile_report", hostname: "infirals.in", ...check });
    }
    assert.equal(url, "https://api.resend.com/emails");
    sent.push({ body: JSON.parse(init.body), idempotencyKey: init.headers["Idempotency-Key"] });
    return Response.json({ id: "test-resend-id" }, { status: sendStatus });
  });
  return { sent, fetcher };
}

test("delivers to INFIRALS with the submitted email as Reply-To and safely formatted details", async t => {
  const { sent } = service(t);
  const response = await POST(request({ ...report, to: "untrusted@example.test" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { reference: report.requestId });
  const mail = sent[0].body;
  assert.deepEqual(mail.to, ["help@infirals.in"]);
  assert.equal(mail.reply_to, report.email);
  assert.equal(mail.subject, "Profile report for @example_gamer");
  assert.ok(mail.text.includes("https://infirals.in/u/example_gamer"));
  assert.ok(mail.text.includes(report.fullName));
  assert.ok(mail.html.includes("&lt;img"));
  assert.ok(!mail.html.includes("<img src=x"));

  assert.equal((await POST(request({ ...report, token: "fresh-token" }))).status, 200);
  assert.equal(sent[0].idempotencyKey, sent[1].idempotencyKey);
});

test("rejects invalid submissions before sending or calling the security provider", async t => {
  const { fetcher } = service(t);
  assert.equal((await POST(request(report, { origin: "https://other.example" }))).status, 403);
  assert.equal((await POST(request({ ...report, email: "invalid\r\nBcc: x@example.com" }))).status, 400);
  assert.equal((await POST(request({ ...report, details: "" }))).status, 400);
  assert.equal((await POST(request({ ...report, details: "x".repeat(8200) }))).status, 413);
  assert.equal((await POST(request({ ...report, token: "" }))).status, 403);
  assert.equal(fetcher.mock.callCount(), 0);
});

test("a security token issued for a different action cannot send a report", async t => {
  const { sent } = service(t, { check: { action: "notify" } });
  assert.equal((await POST(request())).status, 403);
  assert.equal(sent.length, 0);
});

test("provider errors do not report a successful submission", async t => {
  service(t, { sendStatus: 429 });
  const response = await POST(request());
  assert.equal(response.status, 503);
  assert.equal((await response.json()).reference, undefined);
});
