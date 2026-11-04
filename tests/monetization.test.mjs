import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/monetization.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { adsenseConfiguration } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("advertising requires a real publisher and both explicit readiness gates", () => {
  const keys = ["ADSENSE_PUBLISHER_ID", "ADSENSE_ARTICLE_SLOT", "ADSENSE_SERVING_ENABLED", "ADSENSE_CONSENT_READY"];
  const original = keys.map(key => process.env[key]);
  try {
    for (const key of keys) delete process.env[key];
    assert.equal(adsenseConfiguration().servingEnabled, false);
    assert.equal(adsenseConfiguration().publisherId, "ca-pub-7722122582852042");
    process.env.ADSENSE_SERVING_ENABLED = "true";
    assert.equal(adsenseConfiguration().servingEnabled, false);
    process.env.ADSENSE_CONSENT_READY = "true";
    process.env.ADSENSE_ARTICLE_SLOT = "1234567890";
    assert.equal(adsenseConfiguration().servingEnabled, true);
    assert.equal(adsenseConfiguration().articleSlot, "1234567890");
    for (const invalid of ["", "pub-123", "ca-pub-1234567890123456\nINJECTED", "<script>"]) {
      process.env.ADSENSE_PUBLISHER_ID = invalid;
      assert.equal(adsenseConfiguration().publisherId, null);
      assert.equal(adsenseConfiguration().servingEnabled, false);
    }
    process.env.ADSENSE_ARTICLE_SLOT = "not-a-slot";
    assert.equal(adsenseConfiguration().articleSlot, null);
  } finally {
    keys.forEach((key, i) => { if (original[i] === undefined) delete process.env[key]; else process.env[key] = original[i]; });
  }
});
