// Run: node --experimental-strip-types --test tests/motion-preference.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { getMotionPreference } from "../src/lib/motion-preference.ts";
import { refreshLayoutBootstrap } from "../src/lib/refresh-layout.ts";

test("site motion stays enabled regardless of legacy pauses or device settings", () => {
  for (const pathname of ["/", "/esports", "/creators", "/xskills", "/blog"]) {
    for (const reduced of [true, false]) {
      for (const saved of [null, "on", "off", "invalid"]) {
        globalThis.localStorage = { getItem: () => saved };
        globalThis.matchMedia = () => ({ matches: reduced });
        globalThis.location = { pathname };
        assert.equal(getMotionPreference(), true, `${pathname}, reduced=${reduced}, saved=${saved}`);
        if (pathname === "/") continue;
        const document = { documentElement: { dataset: {} } };
        vm.runInNewContext(refreshLayoutBootstrap, {
          location: { pathname }, localStorage: globalThis.localStorage,
          document, performance: { getEntriesByType: () => [{ type: "navigate" }] },
          sessionStorage: { getItem: () => null },
        });
        assert.equal(document.documentElement.dataset.motion === "on", getMotionPreference());
      }
    }
  }
});

test("unavailable storage does not disable site motion", () => {
  globalThis.localStorage = {
    getItem: () => { throw new Error("Storage unavailable"); },
    setItem: () => { throw new Error("Storage unavailable"); },
  };
  assert.equal(getMotionPreference(), true);
});
