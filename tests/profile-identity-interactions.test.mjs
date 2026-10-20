import test from "node:test";
import assert from "node:assert/strict";
import { nextRenameDate, squareCrop, validBio, validUsername, wordCount } from "../src/components/account/profile-design/profile-identity-model.ts";

test("bio limits count Unicode code points and words, including repeated whitespace", () => {
  assert.equal(wordCount("  hello\nworld  "), 2);
  assert.equal(wordCount(" \n "), 0);
  assert.equal(validBio("🙂".repeat(250)), true);
  assert.equal(validBio("🙂".repeat(251)), false);
  assert.equal(validBio(Array(50).fill("a").join(" ")), true);
  assert.equal(validBio(Array(51).fill("a").join(" ")), false);
});
test("local username syntax rejects whitespace, URL syntax and invalid lengths", () => {
  for (const value of ["player_one", "abc", "2player", "a".repeat(24)]) assert.equal(validUsername(value), true);
  for (const value of ["ab", "a".repeat(25), "Player", "_player", "a b", "<img>", "https://x"]) assert.equal(validUsername(value), false);
});
test("username cooldown is exactly 90 elapsed days across month and leap-year boundaries", () => {
  for (const value of ["2026-01-31T08:00:00.000Z", "2028-01-31T08:00:00.000Z", "2026-12-15T08:00:00.000Z"]) {
    assert.equal(Date.parse(nextRenameDate(value)) - Date.parse(value), 90 * 24 * 60 * 60 * 1000);
  }
});
test("square crops stay inside portrait and landscape images at every supported adjustment", () => {
  for (const [width, height] of [[640, 1200], [1600, 800], [512, 512]]) {
    for (const zoom of [1, 1.5, 3]) for (const x of [0, .5, 1]) for (const y of [0, .5, 1]) {
      const crop = squareCrop(width, height, zoom, x, y);
      assert.ok(crop.size > 0 && crop.size <= Math.min(width, height));
      assert.ok(crop.x >= 0 && crop.y >= 0);
      assert.ok(crop.x + crop.size <= width && crop.y + crop.size <= height);
    }
  }
});
