import test from "node:test";
import assert from "node:assert/strict";
import { reorderGames, boundedPercent } from "../src/components/account/profile-design/dashboard-model.ts";

test("game priority moves in either direction without mutating the saved snapshot", () => {
  const saved = Object.freeze(["valorant", "cyberpunk", "elden", "rdr"]);
  const draft = reorderGames(saved, "rdr", "valorant");
  assert.deepEqual(draft, ["rdr", "valorant", "cyberpunk", "elden"]);
  assert.deepEqual(saved, ["valorant", "cyberpunk", "elden", "rdr"]);
  assert.deepEqual(reorderGames(draft, "rdr", "elden"), [...saved]);
});

test("invalid or cancelled drag identities cannot remove or insert a game", () => {
  const order = ["valorant", "cyberpunk", "elden"];
  for (const [from, to] of [["foreign", "elden"], ["valorant", "foreign"], ["", "cyberpunk"], ["elden", "elden"]]) {
    assert.strictEqual(reorderGames(order, from, to), order);
  }
});

test("repeated priority changes retain exactly the original unique games", () => {
  let order = ["valorant", "cyberpunk", "elden", "rdr"];
  const original = [...order].sort();
  for (let iteration = 0; iteration < 40; iteration++) {
    order = reorderGames(order, order[iteration % 4], order[(iteration + 2) % 4]);
    assert.deepEqual([...order].sort(), original);
    assert.equal(new Set(order).size, 4);
  }
});

test("manual percentages reject nonfinite values and remain in the requested range", () => {
  assert.equal(boundedPercent(Number.NaN), 0);
  assert.equal(boundedPercent(Infinity), 0);
  assert.equal(boundedPercent(-12), 0);
  assert.equal(boundedPercent(120), 100);
  assert.equal(boundedPercent(63.5), 64);
});
