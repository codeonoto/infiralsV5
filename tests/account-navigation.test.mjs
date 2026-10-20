import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { isAccountFlowRoute } from "../src/lib/accounts/navigation.ts";
import { refreshLayoutBootstrap } from "../src/lib/refresh-layout.ts";

test("strip exclusions cover account routes without catching similarly named public routes", () => {
  for (const route of ["/auth/callback", "/account", "/account/onboarding", "/account/profile/edit/other"]) assert.equal(isAccountFlowRoute(route), true);
  for (const route of ["/", "/auth", "/about", "/authors", "/accounting", "/account/profile/edit"]) assert.equal(isAccountFlowRoute(route), false);
});

test("reload bootstrap restores auth strips while excluding callbacks and profile setup", () => {
  for (const path of ["/auth", "/auth/callback", "/account/onboarding", "/about", "/account/profile/edit", "/account/profile/edit/other"]) {
    const dataset = {};
    vm.runInNewContext(refreshLayoutBootstrap, {
      location: { pathname: path }, document: { documentElement: { dataset } },
      performance: { getEntriesByType: () => [{ type: "reload" }] },
      sessionStorage: { getItem: () => null }, setTimeout: () => {},
    });
    assert.equal(dataset.routeRefresh, ["/auth", "/about"].includes(path) ? "true" : undefined);
  }
});
