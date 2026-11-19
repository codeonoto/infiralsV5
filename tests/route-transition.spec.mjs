// Run against a local preview with node tests/route-transition.spec.mjs.
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const base = process.env.ROUTE_TRANSITION_TEST_URL || "http://127.0.0.1:3001";
const playwright = path.join(process.env.USERPROFILE, ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs");
const { chromium } = await import(pathToFileURL(playwright).href);
const browser = await chromium.launch({ channel: "msedge", headless: true });
let releaseDestination;
const destinationReady = new Promise(resolve => { releaseDestination = resolve; });
let releaseCreatorRequest;
const creatorRequestReady = new Promise(resolve => { releaseCreatorRequest = resolve; });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let held = false;
  await page.route(url => url.pathname === "/esports", async route => {
    held = true;
    await destinationReady;
    await route.continue();
  });
  await page.goto(`${base}/about`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.motion === "on");
  const cover = page.locator(".site-route-transition");
  await page.getByRole("link", { name: "Esports", exact: true }).first().click({ noWaitAfter: true });
  await page.locator('.site-route-transition[data-phase="covered"]').waitFor();

  const retry = cover.getByRole("button", { name: "Retry", exact: true });
  await retry.waitFor({ timeout: 12_000 });
  assert.ok(held, "The destination request must still be held");
  assert.equal(new URL(page.url()).pathname, "/about");
  assert.equal(await cover.getAttribute("data-phase"), "covered");
  assert.ok(await retry.evaluate(button => button === document.activeElement));
  assert.ok(await cover.locator(".site-transition-tile").evaluateAll(tiles =>
    tiles.every(tile => ["inset(0%)", "inset(0px)"].includes(getComputedStyle(tile).clipPath))
  ), "The old page must stay fully covered");

  releaseDestination();
  await page.waitForURL(`${base}/esports`);
  await page.getByRole("heading", { name: "Esports", exact: true, level: 1 }).waitFor();
  await cover.waitFor({ state: "hidden" });
  await retry.waitFor({ state: "hidden" });

  await page.goBack();
  await page.waitForURL(`${base}/about`);
  await cover.waitFor({ state: "hidden" });
  console.log("PASS: slow navigation kept the previous page covered, revealed Esports, and returned with Back.");
  await page.close();

  const retryPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await retryPage.route(url => url.pathname === "/creators", async route => {
    if (!route.request().isNavigationRequest()) await creatorRequestReady;
    await route.continue().catch(error => {
      if (!retryPage.isClosed()) throw error;
    });
  });
  await retryPage.goto(`${base}/about`, { waitUntil: "domcontentloaded" });
  await retryPage.waitForFunction(() => document.documentElement.dataset.motion === "on");
  await retryPage.getByRole("link", { name: "Creators", exact: true }).first().click({ noWaitAfter: true });
  await retryPage.getByRole("button", { name: "Retry", exact: true }).waitFor({ timeout: 12_000 });
  await retryPage.keyboard.press("Enter");
  await retryPage.waitForURL(`${base}/creators`, { waitUntil: "domcontentloaded" });
  const navigation = await retryPage.evaluate(() => performance.getEntriesByType("navigation")[0]?.name);
  assert.equal(navigation, `${base}/creators`, "Retry must open a fresh document for the stalled destination");
  console.log("PASS: keyboard Retry opened the stalled destination directly.");
} finally {
  releaseDestination();
  await browser.close();
  releaseCreatorRequest();
}
