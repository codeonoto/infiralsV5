import assert from "node:assert/strict";
import test from "node:test";
import { authMode, readAuthDraft, serializeAuthDraft, authDraftLifetime } from "../src/lib/accounts/auth-view.ts";

const now = 10000000;
const draft = (mode, verification = null) => ({ mode, verification, email: "player@example.com", username: "player_01", marketing: false, terms: true, recovering: false, cooldown: now + 60000 });

test("all auth views survive serialization; unknown URL views use login", () => {
  for (const mode of ["login", "signup", "otp", "reset"]) {
    assert.equal(authMode(mode), mode);
    assert.deepEqual(readAuthDraft(serializeAuthDraft(draft(mode), now), mode, now), draft(mode));
  }
  for (const value of [undefined, "profile", ["signup"], "<script>"]) assert.equal(authMode(value), "login");
});

test("pending signup, email OTP and recovery resume without storing credentials", () => {
  for (const [mode, verification] of [["signup", "signup"], ["otp", "email"], ["reset", "recovery"]]) {
    const raw = serializeAuthDraft({ ...draft(mode, verification), password: "secret", code: "123456", token: "captcha" }, now);
    assert.equal(readAuthDraft(raw, mode, now).verification, verification);
    assert.equal(/secret|123456|captcha|password|token/.test(raw), false);
  }
  const recovering = { ...draft("reset"), recovering: true };
  assert.equal(readAuthDraft(serializeAuthDraft(recovering, now), "reset", now).recovering, true);
});

test("stale, malformed, mismatched and impossible verification drafts are rejected", () => {
  const raw = serializeAuthDraft(draft("signup", "signup"), now);
  assert.equal(readAuthDraft(raw, "login", now), null);
  assert.equal(readAuthDraft(raw, "signup", now + authDraftLifetime + 1), null);
  assert.equal(readAuthDraft(raw, "signup", now - 1), null);
  assert.equal(readAuthDraft("invalid", "login", now), null);
  assert.equal(readAuthDraft(serializeAuthDraft(draft("login", "signup"), now), "login", now).verification, null);
  assert.equal(readAuthDraft(serializeAuthDraft({ ...draft("otp", "email"), email: "" }, now), "otp", now).verification, null);
});
