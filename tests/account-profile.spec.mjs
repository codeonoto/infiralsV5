import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUsername, validUsername, validBirthdate } from "../src/lib/accounts/profile.ts";

const origin = process.env.TEST_BASE_URL || "http://localhost:3001";
test("birthdate validation accepts real calendar days and rejects invalid and future dates", () => {
  for (const value of ["", "2001-02-29", "2000-02-30", "2000-13-01", "0000-01-01", "2999-01-01", "2000-2-1"]) assert.equal(validBirthdate(value, "2026-10-16"), false, value);
  for (const value of ["2000-02-29", "0001-01-01", "2026-10-16"]) assert.equal(validBirthdate(value, "2026-10-16"), true, value);
});
test("username validation canonicalizes case and rejects unsafe handles", () => {
  assert.equal(normalizeUsername("  Player_01 "), "player_01");
  assert.ok(validUsername(normalizeUsername("Player_01")));
  for (const name of ["ab", "_player", "a".repeat(25), "user name", "user@example.com", "../admin", "player💚", "Player"]) assert.equal(validUsername(name), false, name);
});
test("anonymous users cannot create profiles", async () => {
  const response = await fetch(`${origin}/account/profile`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ username: "player_01", termsAccepted: true, marketingOptIn: false }) });
  assert.equal(response.status, 401);
  assert.match(response.headers.get("cache-control"), /no-store/);
});
test("cross-origin profile writes are rejected", async () => {
  const response = await fetch(`${origin}/account/profile`, { method: "POST", headers: { Origin: "https://unrelated.example", "Content-Type": "application/json" }, body: "{}" });
  assert.equal(response.status, 403);
});
test("onboarding requires a verified session", async () => {
  const response = await fetch(`${origin}/account/onboarding`, { redirect: "manual" });
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location"), origin).pathname, "/auth");
});
test("identifier login rejects cross-origin requests before lookup", async () => {
  const response = await fetch(`${origin}/auth/email`, { method: "POST", headers: { Origin: "https://unrelated.example", "Content-Type": "application/json" }, body: JSON.stringify({ action: "password", identifier: "player_01", password: "not-a-real-credential" }) });
  assert.equal(response.status, 403);
});
test("password and code-send requests fail closed without a CAPTCHA token", async () => {
  for (const action of ["password", "send", "recovery"]) {
    const response = await fetch(`${origin}/auth/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ action, identifier: "player_01" }) });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /security check/);
  }
});
test("invalid verification codes are rejected before identifier lookup", async () => {
  const response = await fetch(`${origin}/auth/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ action: "verify", identifier: "player_01", code: "invalid" }) });
  assert.equal(response.status, 400);
});
