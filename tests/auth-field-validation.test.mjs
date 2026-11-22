import assert from "node:assert/strict";
import test from "node:test";
import { authFieldError, authSubmissionErrors } from "../src/lib/accounts/field-validation.ts";
import { under18AtRegistration } from "../src/lib/accounts/profile.ts";

const field = (name, value, validity = {}, minLength = 1) => ({ name, value, minLength, validity: { valid: true, valueMissing: false, typeMismatch: false, patternMismatch: false, ...validity } });

test("date of birth errors identify missing and future dates", () => {
  assert.equal(authFieldError(field("dob", "", { valid: false, valueMissing: true })), "Enter your date of birth.");
  assert.match(authFieldError(field("dob", "2999-01-01", { valid: false, rangeOverflow: true })), /not in the future/);
  assert.equal(authFieldError(field("dob", "2000-02-29")), "");
});

test("signup recognises the 18th birthday and handles leap-day births", () => {
  assert.equal(under18AtRegistration("2008-11-22", "2026-11-22"), false);
  assert.equal(under18AtRegistration("2008-11-23", "2026-11-22"), true);
  assert.equal(under18AtRegistration("2008-02-29", "2026-02-28"), true);
  assert.equal(under18AtRegistration("2008-02-29", "2026-03-01"), false);
});

test("username errors explain unsafe and short handles", () => {
  assert.match(authFieldError(field("username", "ab")), /3–24/);
  assert.match(authFieldError(field("username", "_player")), /starting/);
  assert.equal(authFieldError(field("username", "Player_12")), "");
});
test("email and required consent errors identify the correction", () => {
  assert.equal(authFieldError(field("email", "invalid", { valid: false, typeMismatch: true })), "Enter a valid email address.");
  assert.match(authFieldError(field("terms", "on", { valid: false, valueMissing: true })), /Accept the Terms/);
});
test("password length stays specific to login or signup", () => {
  assert.equal(authFieldError(field("password", "short", {}, 1)), "");
  assert.match(authFieldError(field("password", "1234567", {}, 8)), /8 characters/);
  assert.equal(authFieldError(field("password", "12345678", {}, 8)), "");
});
test("invalid codes use the actual accepted digit range", () => {
  assert.match(authFieldError(field("code", "abc", { valid: false, patternMismatch: true })), /6–10 digit/);
  assert.equal(authFieldError(field("code", "123456")), "");
});

test("submit reports short username, missing DOB and missing consent together", () => {
  const errors = authSubmissionErrors([
    field("username", "ab"),
    field("dob", "", { valid: false, valueMissing: true }),
    field("terms", "on", { valid: false, valueMissing: true }),
  ]);
  assert.deepEqual(Object.keys(errors), ["username", "dob", "terms"]);
  assert.match(errors.username, /too short/);
  assert.match(errors.dob, /date of birth/);
  assert.match(errors.terms, /Accept the Terms/);
});

test("OTP and recovery validation skip inactive controls and verified readonly identity", () => {
  const errors = authSubmissionErrors([
    { ...field("username", ""), disabled: true },
    { ...field("email", "", { valid: false, valueMissing: true }), readOnly: true },
    field("code", "abc", { valid: false, patternMismatch: true }),
  ]);
  assert.deepEqual(Object.keys(errors), ["code"]);
  assert.deepEqual(authSubmissionErrors([field("password", "12345678", {}, 8)]), {});
  assert.match(authSubmissionErrors([field("password", "short", {}, 8)]).password, /8 characters/);
});
