import test from "node:test";
import assert from "node:assert/strict";
import { profileReviewPolicy } from "../src/components/account/profile-design/profile-review-state.ts";

test("unreleased services stay coming soon in every review mode", () => {
  for (const panel of ["coins", "redeem"]) for (const state of ["Populated", "Empty", "Loading", "Error"]) {
    assert.deepEqual(profileReviewPolicy(panel, state), { comingSoon: true, empty: false, loading: false, error: false });
  }
});
test("empty previews affect data collections and preserve available settings and website progress", () => {
  for (const panel of ["overview", "favourites", "socials", "blocked-users"]) assert.equal(profileReviewPolicy(panel, "Empty").empty, true);
  for (const panel of ["account", "public-profile", "notifications", "progress", "billing"]) assert.equal(profileReviewPolicy(panel, "Empty").empty, false);
});
test("loading and errors have independent behavior on available panels", () => {
  assert.equal(profileReviewPolicy("overview", "Loading").loading, true);
  assert.equal(profileReviewPolicy("account", "Error").error, true);
  assert.equal(profileReviewPolicy("overview", "Populated").loading, false);
});
