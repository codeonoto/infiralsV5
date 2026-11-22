import assert from "node:assert/strict";
import { test } from "node:test";
import { clearKaiProgress, readKaiProgress, saveKaiProgress } from "../src/lib/accounts/kai-progress.ts";

test("Kai accepts age from DOB and drops ages saved by the old slider", () => {
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const entries = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: key => entries.get(key) ?? null,
      setItem: (key, value) => entries.set(key, value),
      removeItem: key => entries.delete(key),
    },
  });
  try {
    const key = "infirals-kai-progress";
    const challengeId = "guardian-challenge-123";
    const expiresAt = Date.now() + 60_000;
    entries.set(key, JSON.stringify({ age: 16, expiresAt }));
    assert.equal(readKaiProgress().age, undefined);

    entries.set(key, JSON.stringify({ age: 16, challengeId, expiresAt }));
    assert.deepEqual(readKaiProgress(), { age: undefined, challengeId });

    clearKaiProgress();
    saveKaiProgress({ age: 16 });
    saveKaiProgress({ challengeId });
    assert.deepEqual(readKaiProgress(), { age: 16, challengeId });

    entries.set(key, JSON.stringify({ age: 18, version: 2, expiresAt }));
    assert.equal(readKaiProgress().age, undefined);
    entries.set(key, JSON.stringify({ age: 16, version: 2, expiresAt: Date.now() - 100 }));
    assert.deepEqual(readKaiProgress(), {});
  } finally {
    clearKaiProgress();
    if (originalStorage) Object.defineProperty(globalThis, "sessionStorage", originalStorage);
    else delete globalThis.sessionStorage;
  }
});
