import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/privacy/advertising-consent.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { publicAdvertisingPath, watchAdvertisingChoices, openAdvertisingChoices } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("consent scripts exclude private route entry points", () => {
  for (const path of ["/admin", "/admin/articles", "/auth", "/account/profile/edit", "/u/sblock", "/api/admin", "/dev/preview"]) assert.equal(publicAdvertisingPath(path), false, path);
  for (const path of ["/", "/privacy", "/news/games/article", "/guides/minecraft/article", "/blog/article", "/about"]) assert.equal(publicAdvertisingPath(path), true, path);
});

test("Google's framework decides availability and its listener is removed on cleanup", () => {
  const states = [];
  let listener;
  const calls = [];
  const browser = { __tcfapi(command, version, callback, id) { calls.push({ command, version, id }); if (command === "addEventListener") listener = callback; } };
  const stop = watchAdvertisingChoices(browser, state => states.push(state));
  assert.deepEqual(states, []);
  browser.googlefc.callbackQueue[0].CONSENT_API_READY();
  listener({ listenerId: 42 }, true);
  assert.deepEqual(states, []); // Undefined applicability must not be treated as consent.
  listener({ listenerId: 42, gdprApplies: false }, true);
  listener({ listenerId: 42, gdprApplies: true }, true);
  assert.deepEqual(states, ["not-required", "ready"]);
  stop();
  listener({ listenerId: 42, gdprApplies: true }, true);
  assert.deepEqual(states, ["not-required", "ready"]);
  assert.deepEqual(calls.at(-1), { command: "removeEventListener", version: 2, id: 42 });
});

test("late SDK callbacks cannot update an unmounted control", () => {
  const browser = {};
  const states = [];
  const stop = watchAdvertisingChoices(browser, state => states.push(state));
  stop();
  browser.googlefc.callbackQueue[0].CONSENT_API_READY();
  assert.deepEqual(states, []);
});

test("a TCF listener ID arriving after unmount is still removed", () => {
  let listener;
  const removed = [];
  const browser = { __tcfapi(command, version, callback, id) { if (command === "addEventListener") listener = callback; else removed.push(id); } };
  const stop = watchAdvertisingChoices(browser, () => assert.fail("Unmounted control updated"));
  browser.googlefc.callbackQueue[0].CONSENT_API_READY();
  stop();
  listener({ listenerId: 7, gdprApplies: true }, true);
  assert.deepEqual(removed, [7]);
});

test("revocation uses Google's supported queue and unavailable APIs fail closed", () => {
  assert.equal(openAdvertisingChoices({}), false);
  let revocations = 0;
  const browser = { googlefc: { callbackQueue: [], showRevocationMessage() { revocations++; } } };
  assert.equal(openAdvertisingChoices(browser), true);
  assert.equal(revocations, 0);
  browser.googlefc.callbackQueue[0]();
  assert.equal(revocations, 1);
});
