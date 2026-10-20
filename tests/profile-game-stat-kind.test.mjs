import test from "node:test";
import assert from "node:assert/strict";
import { usesGameRank } from "../src/components/account/profile-design/profile-game-stat-kind.ts";

test("searched FPS games use rank even with missing or false ranked metadata", () => {
  assert.equal(usesGameRank({ category: "FPS", ranked: false }), true);
  assert.equal(usesGameRank({ category: "FPS" }), true);
});

test("story library categories use completion rather than rank", () => {
  for (const category of ["AAA", "Souls", "Arcade", "MOBA", "Sports"]) {
    assert.equal(usesGameRank({ category, ranked: true }), false);
  }
});

test('Free Fire editions use peak rank without being incorrectly relabeled first-person shooters',()=>{
 for(const name of ['Garena Free Fire','Free Fire MAX'])assert.equal(usesGameRank({category:'Shooter',name}),true);
 assert.equal(usesGameRank({category:'Shooter',name:'An unrelated shooter'}),false);
});
