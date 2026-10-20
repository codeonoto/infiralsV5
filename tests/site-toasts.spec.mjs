// Read-only page/UI verification. No account creation, submission, or database writes.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const base=process.env.TOAST_TEST_URL||'http://localhost:3001';
const visitor=process.argv[2];
if(!visitor?.startsWith('/u/'))throw Error('Pass an existing public visitor path as the first argument.');
const {chromium}=await import(pathToFileURL(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
const check=async(name,run)=>{await run();results.push({name,result:'PASS'});console.log('PASS '+name);};
try {
 const context=await browser.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write']});
 const page=await context.newPage();await page.goto(base+visitor);
 await page.getByRole('button',{name:'Share profile',exact:true}).waitFor();
 const cookie=page.getByRole('button',{name:'Essential only',exact:true});await cookie.waitFor();await cookie.click();
 const card=page.locator('.site-toast-card');
 const position=()=>card.evaluate(n=>{const host=n.closest('[data-sonner-toaster]');return host.dataset.yPosition+'-'+host.dataset.xPosition;});
 await check('Visitor success toast fills over four seconds and closes while hovered',async()=>{
  await page.getByRole('button',{name:'Share profile',exact:true}).click();await card.waitFor();
  const shownAt=Date.now();
  assert.equal(await card.getAttribute('data-feedback'),'success');assert.equal(Math.round((await card.boundingBox()).width),380);
  assert.equal(await position(),'bottom-right');
  assert.ok(await card.evaluate(n=>getComputedStyle(n).getPropertyValue('--toast-page-start').trim()));
  const hoverBox=await card.boundingBox();await page.mouse.move(hoverBox.x+hoverBox.width/2,hoverBox.y+hoverBox.height/2);await page.waitForTimeout(1800);
  const progress=await card.locator('.site-toast-fill').evaluate(n=>1+new DOMMatrixReadOnly(getComputedStyle(n).transform).m41/n.getBoundingClientRect().width);
  const barProgress=await card.locator('.site-toast-progress').evaluate(n=>new DOMMatrixReadOnly(getComputedStyle(n).transform).a);assert.ok(barProgress>.3&&barProgress<.9,String(barProgress));
  assert.ok(progress>.3&&progress<.9,String(progress));assert.ok(Math.abs(progress-barProgress)<.05);assert.equal(await card.locator('.site-toast-progress').evaluate(n=>getComputedStyle(n).animationDuration),'4s');await page.screenshot({path:'output/shared-toast-success.png'});await card.screenshot({path:'output/shared-toast-success-card.png'});
  await page.waitForTimeout(Math.max(0,3000-(Date.now()-shownAt)));assert.equal(await card.isVisible(),true);
  await card.waitFor({state:'detached',timeout:2000});
 });
 await check('Information uses the same width and manual close works',async()=>{
  await page.getByRole('button',{name:'Download',exact:true}).click();await card.waitFor();
  assert.equal(await card.getAttribute('data-feedback'),'info');assert.equal(Math.round((await card.boundingBox()).width),380);
  await page.screenshot({path:'output/shared-toast-info.png'});
  await page.getByRole('button',{name:'Dismiss profile notification'}).click();await card.waitFor({state:'detached'});
 });
 await check('Auth validation uses the same shared error component without submitting credentials',async()=>{
  await page.goto(base+'/auth');await page.locator('#account-email').waitFor();
  await page.locator('form').filter({has:page.locator('#account-email')}).evaluate(n=>n.reportValidity());
  await card.waitFor();assert.equal(await card.getAttribute('data-feedback'),'error');assert.equal(Math.round((await card.boundingBox()).width),380);
  await page.waitForTimeout(350);
  await page.screenshot({path:'output/shared-toast-error.png'});
  await page.getByRole('button',{name:'Dismiss notification',exact:true}).click();await card.waitFor({state:'detached'});
 });
 await check('Mobile width, clipboard failure recovery and reduced-motion four-second expiry',async()=>{
  await page.setViewportSize({width:320,height:740});await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Injected clipboard failure');}}});});
  await page.goto(base+visitor);await page.getByRole('button',{name:'Share profile',exact:true}).click();await card.waitFor();
  assert.equal(await card.getAttribute('data-feedback'),'error');assert.equal(Math.round((await card.boundingBox()).width),288);
  assert.equal(await position(),'bottom-center');
  const mobileBox=await card.boundingBox();assert.ok(Math.abs(mobileBox.x+mobileBox.width/2-160)<1);
  assert.equal(await page.getByRole('textbox',{name:'Profile link',exact:true}).isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:'output/shared-toast-mobile.png'});await card.waitFor({state:'detached',timeout:5500});
 });
 await check('Replacing the same toast restarts both its fill and full four-second lifetime',async()=>{
  await page.getByRole('button',{name:'Download',exact:true}).click();await card.waitFor();await page.waitForTimeout(1400);
  await page.getByRole('button',{name:'Download',exact:true}).click();await page.waitForTimeout(2800);
  assert.equal(await card.isVisible(),true);await card.waitFor({state:'detached',timeout:3500});
 });
 await check('Dark profile uses its saved palette and retains readable toast text',async()=>{
  await page.setViewportSize({width:1440,height:900});await page.goto(base+'/dev/profile-design');
  await page.waitForFunction(()=>document.querySelector('main[data-profile-theme]')?.style.getPropertyValue('--profile-layout-height')==='1000px');
  await page.getByRole('button',{name:'Public profile',exact:true}).first().click();await page.getByRole('button',{name:'Dark',exact:true}).click();
  await page.getByRole('button',{name:'Save profile',exact:true}).click();await card.waitFor();
  assert.equal(await card.getAttribute('data-feedback'),'error');
  assert.equal(await position(),'top-right');
  assert.equal(await card.evaluate(n=>getComputedStyle(n).getPropertyValue('--toast-text').trim()),'#f5f5ed');
  assert.equal(await card.evaluate(n=>getComputedStyle(n).getPropertyValue('--toast-page-start').trim()),'#252b27');
  await page.screenshot({path:'output/shared-toast-dark.png'});await page.getByRole('button',{name:'Dismiss profile notification'}).click();
  await card.waitFor({state:'detached'});await page.setViewportSize({width:320,height:740});
  const cookieDismiss=page.getByRole('button',{name:'Dismiss cookie notice',exact:true});if(await cookieDismiss.isVisible())await cookieDismiss.click();
  await page.getByRole('button',{name:'Save profile',exact:true}).click();await card.waitFor();assert.equal(await position(),'top-center');
  const box=await card.boundingBox();assert.ok(Math.abs(box.x+box.width/2-160)<1);await page.getByRole('button',{name:'Dismiss profile notification'}).click();
 });
 await check('Automatic notifications default to top-left on desktop and top-center on mobile',async()=>{
  for(const [width,height,expected] of [[1440,900,'top-left'],[320,740,'top-center']]) {
   const fresh=await browser.newContext({viewport:{width,height}});const auto=await fresh.newPage();await auto.goto(base+'/auth?error=callback');
   const notice=auto.locator('.site-toast-card');await notice.waitFor();
   assert.equal(await notice.evaluate(n=>{const h=n.closest('[data-sonner-toaster]');return h.dataset.yPosition+'-'+h.dataset.xPosition;}),expected);
   await fresh.close();
  }
 });
 await context.close();
} finally {
 await browser.close();
 await fs.writeFile('docs/accounts/profile/evidence/shared-toasts-20261015.json',JSON.stringify({date:new Date().toISOString(),results,expectedGroups:7,passed:results.length===7,scope:'Real local page UI and development-only dark fixture; clipboard failure injected; no member/database mutation'},null,2)+'\n');
}
