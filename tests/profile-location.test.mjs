import assert from "node:assert/strict";
import test from "node:test";
import { profileSection } from "../src/components/account/profile-design/profile-location.ts";

test("every profile section can be restored from its URL after a reload", () => {
  for (const section of ["overview", "public-profile", "progress", "favourites", "socials", "account", "notifications", "billing", "coins", "redeem"]) {
    const url = new URL("http://localhost:3001/account/profile/edit");
    url.searchParams.set("section", section);
    assert.equal(profileSection(url.searchParams.get("section")), section);
  }
});

test("legacy blocked-users URLs restore the Socials section that now contains blocking",()=>{
  assert.equal(profileSection('blocked-users'),'socials');
});

test("missing or invalid sections fall back to Overview", () => {
  for (const value of [null, "", "unknown", "__proto__", "/account", "favourites:profile"]) {
    assert.equal(profileSection(value), "overview");
  }
});
