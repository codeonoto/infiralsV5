// Disposable real Auth/database stack only. Never targets the hosted project.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

assert.equal(process.env.P2_DISPOSABLE_TEST_WRITES, 'yes');
const base = process.env.P3_API_TEST_URL;
const auth = process.env.P2_SUPABASE_TEST_URL;
for (const url of [base, auth]) assert.ok(['127.0.0.1', 'localhost'].includes(new URL(url).hostname));
const { chromium } = await import(pathToFileURL(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const admin = createClient(auth, process.env.P2_SUPABASE_TEST_SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const users = [], contexts = [], checks = [];
const output = path.resolve('output/qa/account-profile-navigation-20261015');
await fs.mkdir(output, { recursive: true });
async function member(onboard) {
  const username = 'nav_' + randomUUID().replaceAll('-', '').slice(0, 12);
  const email = username + '@example.invalid', password = randomUUID() + 'Ab1!';
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(created.error); users.push(created.data.user.id);
  let cookies = [];
  const client = createServerClient(auth, process.env.P2_SUPABASE_TEST_ANON_KEY, { cookies: { getAll: () => cookies, setAll: values => { for (const value of values) { cookies = cookies.filter(c => c.name !== value.name); cookies.push(value); } } } });
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  if (onboard) assert.ifError((await client.rpc('complete_account_profile', { p_username: username, p_marketing_opt_in: false, p_terms_accepted: true })).error);
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' }); contexts.push(context);
  await context.addCookies(cookies.filter(c => c.value).map(({ name, value }) => ({ name, value, url: base, sameSite: 'Lax' })));
  return { context, page: await context.newPage(), username, email, password };
}
async function home(page) { await page.goto(base + '/'); await page.locator('.home-loader').waitFor({ state: 'hidden', timeout: 20000 }); const cookie=page.getByRole('button',{name:'Dismiss cookie notice',exact:true}); if(await cookie.isVisible()) await cookie.click(); }
async function check(name, fn) { await fn(); checks.push({ name, result: 'PASS' }); console.log('PASS', name); }
let failure;
try {
  const a = await member(true), fresh = await member(false);
  await check('Existing login destination resolves to persistent owner dashboard', async () => {
    await a.page.goto(base + '/account');
    await a.page.locator('main[data-profile-theme]').waitFor();
    assert.equal(new URL(a.page.url()).pathname, '/account/profile/edit');
    assert.ok(!(await a.page.locator('main').innerText()).includes(a.email));
  });
  await check('New member completes actual onboarding then opens own dashboard', async () => {
    await fresh.page.goto(base + '/account');
    await fresh.page.getByRole('heading', { name: 'Choose your username' }).waitFor();
    await fresh.page.locator('#profile-username').fill(fresh.username);
    await fresh.page.locator('#profile-dob').fill('2000-02-29');
    await fresh.page.locator('input[name="terms"]').check();
    await fresh.page.getByRole('button', { name: 'Finish setup' }).click();
    await fresh.page.getByRole('button', { name: 'Public profile', exact: true }).first().waitFor();
    assert.equal(new URL(fresh.page.url()).pathname, '/account/profile/edit');
    const owner = await fresh.context.request.get(base + '/api/member-profile');
    assert.equal((await owner.json()).profile.dob, '2000-02-29');
  });
  await check('Homepage replaces Register now with rocket avatar; private navbar DTO excludes sensitive fields', async () => {
    await home(a.page);
    await a.page.getByRole('button', { name: 'Open profile menu. Website XP coming soon', exact: true }).waitFor();
    assert.equal(await a.page.locator('.header-inner > .reference-nav-actions a.reference-register').count(), 0);
    const response = await a.context.request.get(base + '/account/navigation');
    assert.match(response.headers()['cache-control'], /private, no-store/);
    const body = await response.json();
    assert.deepEqual(Object.keys(body).sort(), ['avatar', 'displayName', 'signedIn']);
    assert.equal(body.displayName, a.username);
    assert.ok(!JSON.stringify(body).includes(a.email));
  });
  for (const width of [1440, 390, 320]) await check(`Profile menu keyboard, Escape and My Profile at ${width}px`, async () => {
    await a.page.setViewportSize({ width, height: 960 });
    await a.page.goto(base + '/');
    const trigger = a.page.getByRole('button', { name: 'Open profile menu. Website XP coming soon', exact: true });
    await trigger.waitFor(); await trigger.focus(); await a.page.keyboard.press('Enter');
    const panel = a.page.locator('.profile-account-dropdown');
    await panel.waitFor();
    assert.equal(await panel.locator('a,button').count(), 2);
    const rect = await panel.boundingBox(); assert.ok(rect.x >= 0 && rect.x + rect.width <= width);
    await a.page.screenshot({ path: path.join(output, `menu-${width}.png`) });
    await a.page.keyboard.press('Escape'); await panel.waitFor({ state: 'hidden' });
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
    await trigger.click(); await a.page.getByRole('link', { name: 'My Profile', exact: true }).click();
    await a.page.locator('main[data-profile-theme]').waitFor();
    assert.equal(new URL(a.page.url()).pathname, '/account/profile/edit');
  });
  await check('Sign out removes authenticated navbar state and rejects former account access', async () => {
    await a.page.goto(base + '/');
    await a.page.getByRole('button', { name: 'Open profile menu. Website XP coming soon', exact: true }).click();
    await a.page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await a.page.waitForURL(base + '/auth', { waitUntil: 'domcontentloaded' });
    assert.equal((await a.context.request.get(base + '/account/navigation')).status(), 401);
    await a.page.goto(base + '/account'); await a.page.waitForURL(base + '/auth');
    await a.page.goto(base + '/'); await a.page.locator('.header-inner > .reference-nav-actions a.reference-register').waitFor();
  });
  if (process.env.ACCOUNT_NAVIGATION_PREVIEW === 'yes') {
    const preview = await member(false);
    await fs.writeFile(path.join(output, 'local-preview-access.json'), JSON.stringify({ origin: base, email: preview.email, password: preview.password, synthetic: true, note: 'Temporary separate local Auth/database; real hosted login is unchanged.' }, null, 2));
    await fs.writeFile(path.join(output, 'results.json'), JSON.stringify({ passed: true, checks, scope: 'Disposable real local services and browser; preview kept running' }, null, 2));
    console.log('PASS local preview ready at ' + base + '/auth. Synthetic access file is private/ignored. Live launch remains held.');
    await new Promise(resolve => { process.once('SIGINT', resolve); process.once('SIGTERM', resolve); });
  }
} catch (error) { failure = error; console.error(error.stack); }
finally {
  for (const context of contexts) await context.close();
  await browser.close();
  for (const id of users) await admin.auth.admin.deleteUser(id);
  await fs.writeFile(path.join(output, 'results.json'), JSON.stringify({ passed: !failure, checks, scope: 'Disposable loopback real Auth/database/browser; no production enable or external OAuth certification', error: failure?.message }, null, 2));
}
if (failure) process.exitCode = 1;
