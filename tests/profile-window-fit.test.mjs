import test from "node:test";
import assert from "node:assert/strict";
import { profileWindowFit } from "../src/components/account/profile-design/profile-window-fit-model.ts";

test("desktop canvas fits both viewport dimensions without enlarging the approved UI", () => {
  assert.deepEqual(profileWindowFit(1920, 1080), { scale: 1, height: 1080 });
  for (const [width, height] of [[1280, 720], [900, 650], [800, 600], [1366, 600]]) {
    const fit = profileWindowFit(width, height);
    assert.ok(fit.scale <= 1 && fit.scale > 0);
    assert.ok(width / fit.scale >= 1600 - .01);
    assert.ok(fit.height >= 900 - .01);
    assert.ok(Math.abs(fit.height * fit.scale - height) < .01);
  }
});
test("phones retain readable full-size controls rather than desktop scaling", () => {
  for (const width of [320, 360, 390, 767]) assert.deepEqual(profileWindowFit(width, 844), { scale: 1, height: 844 });
  assert.deepEqual(profileWindowFit(844, 390, true), { scale: 1, height: 390 });
});
test("a minimized or temporarily zero-size viewport never produces an invalid scale", () => {
  for (const [width, height] of [[0, 0], [900, 0], [0, 600]]) {
    const fit = profileWindowFit(width, height);
    assert.ok(Number.isFinite(fit.scale) && fit.scale > 0);
    assert.ok(Number.isFinite(fit.height) && fit.height > 0);
  }
});
