import test from "node:test";
import assert from "node:assert/strict";
import { categoryShares } from "../src/components/account/profile-design/overview-model.ts";

test("no games produces no chart rows, while a single game produces only its category", () => {
  assert.deepEqual(categoryShares([]), []);
  assert.deepEqual(categoryShares([{ category: "FPS" }]), [{ label: "FPS", value: 100 }]);
});

test("category shares use added game counts and ignore categories with no games", () => {
  assert.deepEqual(categoryShares([{ category: "FPS" }, { category: "AAA" }, { category: "FPS" }, { category: "Souls" }]), [
    { label: "FPS", value: 50 }, { label: "AAA", value: 25 }, { label: "Souls", value: 25 },
  ]);
});

test("rounding sums to 100 percent for uneven category counts without mutating input", () => {
  const games = Object.freeze([{ category: "FPS" }, { category: "AAA" }, { category: "Souls" }]);
  const shares = categoryShares(games);
  assert.equal(shares.reduce((sum, row) => sum + row.value, 0), 100);
  assert.deepEqual(shares.map(row => row.value), [34, 33, 33]);
  assert.deepEqual(games.map(game => game.category), ["FPS", "AAA", "Souls"]);
});
