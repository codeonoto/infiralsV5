// P6 closes previously unasserted boundaries using actual isolated services.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import pg from 'pg';
import sharp from 'sharp';

const base=process.env.P3_API_TEST_URL,authURL=process.env.P2_SUPABASE_TEST_URL;
assert.equal(process.env.P2_DISPOSABLE_TEST_WRITES,'yes');
for(const value of [base,authURL,process.env.P2_SUPABASE_TEST_DB_URL])assert.equal(new URL(value).hostname,'127.0.0.1');
const {chromium}=await import(pathToFileURL(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({channel:'msedge',headless:true});
const admin=createClient(authURL,process.env.P2_SUPABASE_TEST_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const db=new pg.Client({connectionString:process.env.P2_SUPABASE_TEST_DB_URL});await db.connect();
const members=[],contexts=[],checks=[],responses=[],diagnostics=[];let failure,privacyDataset;
const evidence=path.resolve(process.env.PROFILE_TEST_EVIDENCE_DIR||'docs/accounts/profile/evidence');
async function checked(name,fn,scope='actual Edge/Next/Auth/PostgreSQL/private Storage'){await fn();checks.push({name,result:'PASS',scope});console.log('PASS',name);}
async function createMember(){
 const username='p6_'+randomUUID().replaceAll('-','').slice(0,12),email=username+'@example.invalid',password=randomUUID()+'Ab1!';
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(created.error);
 const m={id:created.data.user.id,username,email,password};members.push(m);let cookies=[];
 m.client=createServerClient(authURL,process.env.P2_SUPABASE_TEST_ANON_KEY,{cookies:{getAll:()=>cookies,setAll:values=>{for(const value of values){cookies=cookies.filter(c=>c.name!==value.name);cookies.push(value);}}}});
 assert.ifError((await m.client.auth.signInWithPassword({email,password})).error);
 m.context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});contexts.push(m.context);
 await m.context.addCookies(cookies.filter(c=>c.value).map(({name,value})=>({name,value,url:base,sameSite:'Lax'})));
 m.page=await m.context.newPage();return m;
}
async function api(context,part='',method='GET',body,headers={}){const r=await context.request.fetch(base+'/api/member-profile'+part,{method,headers:{Origin:base,...headers},...(body?{data:body}:{})});return{status:r.status(),value:await r.json()};}
async function owner(m){const r=await api(m.context);assert.equal(r.status,200);return r.value;}
async function save(m,patch){const old=await owner(m);const r=await api(m.context,'','PATCH',{contractVersion:'member-profile-v2',profile:{...old.profile,...patch},expectedRevision:old.profileRevision,requestKey:randomUUID()});assert.equal(r.status,200,JSON.stringify(r.value));return r.value;}
async function upload(m,kind,color){const buffer=await sharp({create:{width:120,height:180,channels:4,background:color}}).png().toBuffer();const r=await m.context.request.post(base+'/api/member-profile/assets',{headers:{Origin:base},multipart:{file:{name:'original.png',mimeType:'image/png',buffer},kind,crop:'null',requestKey:randomUUID()}});assert.equal(r.status(),200,await r.text());return r.json();}
async function visit(page,name){const r=await page.goto(base+'/u/'+name);assert.equal(r.status(),200);await page.getByRole('button',{name:'Share profile',exact:true}).waitFor();const dismiss=page.getByRole('button',{name:'Dismiss cookie notice',exact:true});if(await dismiss.isVisible())await dismiss.click();return r;}
async function open(m){await m.page.goto(base+'/account/profile/edit');await m.page.getByRole('button',{name:'Public profile',exact:true}).first().click();await m.page.locator('#public-profile-bio').waitFor();}
try{
 const a=await createMember(),b=await createMember();
 const guest=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});contexts.push(guest);const page=await guest.newPage();
 await checked('Preserved real onboarding POST/private account; profile feature-off keeps existing account/onboarding',async()=>{
  const c=await createMember();
  for(const m of [a,b,c]){
   const origin=m===c?process.env.P4_FEATURE_OFF_URL:base;
   const r=await m.context.request.post(origin+'/account/profile',{headers:{Origin:origin},data:{username:m.username,termsAccepted:true,marketingOptIn:false}});assert.equal(r.status(),200,await r.text());
   assert.equal((await db.query('select username from public.account_profiles where user_id=$1',[m.id])).rows[0].username,m.username);
   await m.page.goto(base+'/account');assert.ok((await m.page.locator('main').innerText()).includes(m.email));await m.page.getByRole('link',{name:'Edit member profile',exact:true}).waitFor();
  }
  assert.equal((await c.context.request.get(process.env.P4_FEATURE_OFF_URL+'/account')).status(),200);

 });
 await save(a,{displayName:'P6 saved member',dob:'2000-01-01',firstName:'P6_PRIVATE_FIRST',lastName:'P6_PRIVATE_LAST',bio:'P6 saved biography',pronouns:'they/them',location:'Bhopal, Madhya Pradesh, India'});
 await save(b,{displayName:'P6 member B',dob:'2001-02-03'});
 await checked('Saved pronouns/location render; actual HTML and raw Flight RSC exclude private data',async()=>{
  // Populate private collections before scanning, so absent fixture data cannot
  // make a projection privacy assertion vacuously pass.
  const c=members[2],d=await createMember();
  assert.equal((await d.context.request.post(base+'/account/profile',{headers:{Origin:base},data:{username:d.username,termsAccepted:true,marketingOptIn:false}})).status(),200);
  const game=(await db.query('select game_id,provider from member_profile.catalog order by game_id limit 1')).rows[0];
  const record={id:randomUUID(),gameId:game.game_id,provider:game.provider,gamertag:'P6_PRIVATE_GAMERTAG',mode:'manual',status:'Playing',hours:null,completion:null,rank:'',favorite:false};
  assert.equal((await api(a.context,'/library','PATCH',{records:[record],expectedRevision:(await owner(a)).libraryRevision,requestKey:randomUUID()})).status,200);
  assert.equal((await api(a.context,'/preferences','PATCH',{birthdayWishes:true,expectedRevision:(await owner(a)).preferences.revision,requestKey:randomUUID()})).status,200);
  assert.equal((await api(a.context,'/friends','POST',{action:'send',targetUsername:c.username,requestKey:randomUUID()})).status,200);
  assert.equal((await api(c.context,'/friends','POST',{action:'accept',targetId:a.id,requestKey:randomUUID()})).status,200);
  const groupId=randomUUID(),receiptKey=randomUUID();
  assert.equal((await api(a.context,'/groups','PATCH',{groups:[{id:groupId,name:'P6_PRIVATE_GROUP',friendIds:[c.id]}],expectedRevision:(await owner(a)).groupsRevision,requestKey:receiptKey})).status,200);
  assert.equal((await api(a.context,'/friends','POST',{action:'block',targetId:d.id,requestKey:randomUUID()})).status,200);
  privacyDataset=(await db.query(`select
    (select count(*)::int from member_profile.library where owner_id=$1) library,
    (select birthday_wishes from member_profile.preferences where owner_id=$1) "birthdayWishes",
    (select count(*)::int from member_profile.groups where owner_id=$1) groups,
    (select count(*)::int from member_profile.group_members where owner_id=$1) "groupMembers",
    (select count(*)::int from member_profile.blocks where owner_id=$1) blocks,
    (select count(*)::int from member_profile.http_receipts where owner_id=$1 and request_key=$2) "groupReceipt"`,[a.id,receiptKey])).rows[0];
  assert.deepEqual(privacyDataset,{library:1,birthdayWishes:true,groups:1,groupMembers:1,blocks:1,groupReceipt:1});
  const privateValues=[record.id,groupId,receiptKey,record.gamertag,'P6_PRIVATE_GROUP',c.id,d.id,c.email,d.email,c.username,d.username];
  const secrets=[];
  for(const m of [a,b]){const {data}=await m.client.auth.getSession();secrets.push(m.password,data.session.access_token,data.session.refresh_token,(await owner(m)).ownerKey);}
  for(const c of [guest,b.context]){
   for(const rsc of [false,true]){
    const r=await c.request.get(base+'/u/'+a.username+(rsc?'?_rsc=p6':''),{headers:rsc?{RSC:'1'}:{}});assert.equal(r.status(),200);
    assert.match(r.headers()['content-type'],rsc?/text\/x-component/:/text\/html/);assert.match(r.headers()['cache-control'],/no-store/);
    const text=await r.text();for(const marker of [a.email,a.id,b.email,b.id,'P6_PRIVATE_FIRST','P6_PRIVATE_LAST','2000-01-01','birthdayWishes','ownerKey','storage_key','requestKey','firstName','lastName'])assert.ok(!text.includes(marker),'leak '+marker);
    for(const secret of secrets)assert.ok(!text.includes(secret),'private credential or account binding leaked');
    for(const marker of privateValues)assert.ok(!text.includes(marker),'private collection value leaked');
    assert.ok(text.includes('they/them'));assert.ok(text.includes('Bhopal, Madhya Pradesh, India'));
    const file=`p6-${c===guest?'guest':'member'}-${rsc?'flight.txt':'html.txt'}`;await fs.writeFile(path.join(evidence,file),text);responses.push({file,status:r.status(),contentType:r.headers()['content-type'],cacheControl:r.headers()['cache-control'],bytes:Buffer.byteLength(text)});
   }
   const json=await c.request.get(base+'/api/member-profile/public/'+a.username);assert.equal(json.status(),200);assert.match(json.headers()['content-type'],/application\/json/);assert.match(json.headers()['cache-control'],/no-store/);const value=await json.json();assert.equal(value.stats.games,1);assert.equal(value.favourites.length,0);
   for(const marker of [...secrets,...privateValues])assert.ok(!JSON.stringify(value).includes(marker),'private value leaked into public API');
  }
  await visit(page,a.username);assert.match(await page.locator('main').innerText(),/they\/them.*Bhopal, Madhya Pradesh, India/);assert.match(await page.locator('meta[name="robots"]').getAttribute('content'),/noindex/);
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
  assert.equal(await page.getByRole('button',{name:'Share profile',exact:true}).evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
  assert.equal(await page.locator('[data-product-visitor]').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0);
  await open(a);
  const chunks=new Set();for(const p of [page,a.page])for(const url of await p.locator('script[src*="/_next/static/"]').evaluateAll(nodes=>nodes.map(n=>new URL(n.src).pathname)))chunks.add(url);
  assert.ok(chunks.size>0);
  for(const url of chunks){const r=await guest.request.get(base+url);assert.equal(r.status(),200);const text=await r.text();for(const value of [...secrets,...privateValues,process.env.P2_SUPABASE_TEST_SERVICE_KEY,process.env.P2_SUPABASE_TEST_DB_URL,process.env.P3_ADAPTER_TEST_DB_URL,process.env.P3_TEST_JWT_SECRET])assert.ok(!text.includes(value),'private value in served browser chunk');responses.push({kind:'served-browser-chunk',path:url,status:r.status(),bytes:Buffer.byteLength(text)});}
 });
 let character,avatar;
 await checked('Visitor custom character stages privately, renders after Save, replaces and removes through real media',async()=>{
  character=await upload(a,'character',{r:30,g:150,b:80,alpha:0.5});avatar=await upload(a,'avatar','#607080');
  for(const c of [guest,b.context])assert.equal((await c.request.get(base+character.readyPreview)).status(),404);
  await save(a,{avatarAssetId:avatar.assetId,avatarPreference:'custom',character:{kind:'custom',galleryId:null,assetId:character.assetId}});
  await visit(page,a.username);const img=page.locator('img[alt="Custom character artwork"]');await img.waitFor();assert.equal(await img.getAttribute('src'),character.readyPreview);assert.ok(await img.evaluate(el=>el.complete&&el.naturalWidth>0));
  const bytes=await guest.request.get(base+character.readyPreview);assert.match(bytes.headers()['content-type'],/image\/webp/);assert.match(bytes.headers()['cache-control'],/no-store/);assert.equal((await sharp(await bytes.body()).metadata()).hasAlpha,true);
  await page.waitForTimeout(2000);await page.screenshot({path:path.join(evidence,'p6-custom-character-desktop.png')});
  const next=await upload(a,'character','#709040');const old=await owner(a);
  const conflict=await api(a.context,'','PATCH',{contractVersion:'member-profile-v2',profile:{...old.profile,character:{kind:'custom',galleryId:null,assetId:next.assetId}},expectedRevision:old.profileRevision-1,requestKey:randomUUID()});assert.equal(conflict.status,409);assert.equal((await guest.request.get(base+character.readyPreview)).status(),200);assert.equal((await guest.request.get(base+next.readyPreview)).status(),404);
  await save(a,{character:{kind:'custom',galleryId:null,assetId:next.assetId}});assert.equal((await guest.request.get(base+character.readyPreview)).status(),404);character=next;await page.reload();assert.equal(await img.getAttribute('src'),next.readyPreview);
  await save(a,{character:{kind:'none',galleryId:null,assetId:null}});await page.reload();assert.equal(await img.count(),0);assert.equal((await guest.request.get(base+next.readyPreview)).status(),404);
  character=await upload(a,'character','#408070');await save(a,{character:{kind:'custom',galleryId:null,assetId:character.assetId}});
 },'actual image decode/Storage/browser/atomic conflict; INJECTED test moderation approval only');
 await checked('Account unavailable, Auth soft-delete and identified block revoke BOTH attached media kinds',async()=>{
  for(const change of ['available','deleted','banned','blocked']){
   if(change==='available')await db.query('update member_profile.state set available=false where owner_id=$1',[a.id]);
   if(change==='deleted')await db.query('update auth.users set deleted_at=now() where id=$1',[a.id]);
   if(change==='banned')await db.query("update auth.users set banned_until=now()+interval '1 hour' where id=$1",[a.id]);
   if(change==='blocked')assert.equal((await api(a.context,'/friends','POST',{action:'block',targetId:b.id,requestKey:randomUUID()})).status,200);
   try{for(const c of change==='blocked'?[b.context]:[guest,b.context]){assert.equal((await c.request.get(base+'/u/'+a.username)).status(),404);for(const asset of [avatar,character])assert.equal((await c.request.get(base+asset.readyPreview)).status(),404);}if(change!=='blocked')for(const asset of [avatar,character])assert.ok([401,404].includes((await a.context.request.get(base+asset.readyPreview)).status()));}
   finally{if(change==='available')await db.query('update member_profile.state set available=true where owner_id=$1',[a.id]);if(change==='deleted')await db.query('update auth.users set deleted_at=null where id=$1',[a.id]);if(change==='banned')await db.query('update auth.users set banned_until=null where id=$1',[a.id]);if(change==='blocked')await api(a.context,'/friends','POST',{action:'unblock',targetId:b.id,requestKey:randomUUID()});}
   for(const asset of [avatar,character])assert.equal((await guest.request.get(base+asset.readyPreview)).status(),200);
  }
 });
 await checked('Canonical rename uses actual username password handler; old login rejects, email/session remain valid',async()=>{
  const old=a.username,next='p6_new_'+randomUUID().replaceAll('-','').slice(0,10);
  assert.equal((await api(a.context,'/username','POST',{username:next,expectedUsername:old,requestKey:randomUUID()})).status,200);a.username=next;
  assert.equal((await guest.request.get(base+'/u/'+old)).status(),404);await visit(page,next);
  const login=await browser.newContext();contexts.push(login);
  for(const [identifier,status] of [[old,400],[next,200],[a.email,200]]){
   const r=await login.request.post(base+'/auth/email',{headers:{Origin:base},data:{action:'password',identifier,password:a.password,captchaToken:'p6-isolated-no-captcha-service'}});assert.equal(r.status(),status,await r.text());
  }
  assert.equal((await owner(a)).username,next);
  assert.equal((await api(a.context,'/username','POST',{username:old,expectedUsername:next,requestKey:randomUUID()})).status,429);
  const reserved=await api(b.context,'/username','POST',{username:old,expectedUsername:b.username,requestKey:randomUUID()});assert.equal(reserved.status,409);
 },'actual Next identifier resolver/Auth password/canonical SQL; CAPTCHA enforcement unavailable in local Auth, synthetic token only');
 await checked('Delayed committed Save stays pending and prevents a duplicate click until response arrives',async()=>{
  await open(a);await a.page.locator('#public-profile-bio').fill('P6 delayed Save');let release;
  const gate=new Promise(resolve=>{release=resolve;});let committed;
  const reached=new Promise(resolve=>{committed=resolve;});let requests=0;
  const finished=a.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/member-profile'&&r.request().method()==='PATCH');
  await a.page.route('**/api/member-profile',async route=>{if(route.request().method()!=='PATCH')return route.continue();requests++;const response=await route.fetch();committed();await gate;await route.fulfill({response});});
  try{await a.page.getByRole('button',{name:'Save profile',exact:true}).click();await reached;assert.equal(await a.page.getByRole('button',{name:'Save profile',exact:true}).isDisabled(),true);assert.equal(requests,1);}
  finally{release();}
  assert.equal((await finished).status(),200);await a.page.unroute('**/api/member-profile');assert.equal((await owner(a)).profile.bio,'P6 delayed Save');
 },'actual committed Next/Auth/SQL save; INJECTED delayed HTTP response delivery');
 await checked('Offline draft Save has no false success; retry recovers using same pending key',async()=>{
  await open(a);await a.page.locator('#public-profile-bio').fill('P6 offline retained draft');const old=await owner(a);
  await a.context.setOffline(true);await a.page.getByRole('button',{name:'Save profile',exact:true}).click();await a.page.getByRole('button',{name:'Retry same request',exact:true}).waitFor();assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'P6 offline retained draft');
  await a.context.setOffline(false);assert.equal((await owner(a)).profile.bio,old.profile.bio);
  const done=a.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/member-profile'&&r.request().method()==='PATCH');await a.page.getByRole('button',{name:'Retry same request',exact:true}).click();assert.equal((await done).status(),200);assert.equal((await owner(a)).profile.bio,'P6 offline retained draft');
 },'actual Next/Auth/SQL persistence; INJECTED browser offline network');
 await checked('Actual same-browser cookie account switch rejects stale editor from another tab and preserves B',async()=>{
  await open(a);await a.page.locator('#public-profile-bio').fill('P6 A draft must not enter B');const before=await owner(b);
  const other=await a.context.newPage();await other.goto(base+'/account');await a.context.clearCookies();await a.context.addCookies(await b.context.cookies());await other.reload();assert.ok((await other.locator('main').innerText()).includes(b.email));
  const done=a.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/member-profile'&&r.request().method()==='PATCH');await a.page.getByRole('button',{name:'Save profile',exact:true}).click();assert.equal((await done).status(),403);assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'P6 A draft must not enter B');assert.deepEqual((await owner(b)).profile,before.profile);
  a.page.once('dialog',d=>d.accept());await a.page.reload();await a.page.getByRole('button',{name:'Public profile',exact:true}).first().click();assert.equal(await a.page.locator('#public-profile-name').inputValue(),before.profile.displayName);
 });
 await checked('Original Sign out button revokes actual Auth session and denies private routes',async()=>{
  const oldToken=(await members[2].client.auth.getSession()).data.session.access_token;
  const signed=await browser.newContext();contexts.push(signed);await signed.addCookies(await members[2].context.cookies());const p=await signed.newPage();
  p.on('response',r=>{if(r.url().includes('/auth/v1/'))diagnostics.push({path:new URL(r.url()).pathname,status:r.status()});});
  p.on('requestfailed',r=>{if(r.url().includes('/auth/v1/'))diagnostics.push({failedPath:new URL(r.url()).pathname,error:r.failure()?.errorText});});
  p.on('console',m=>{if(m.type()==='error'&&/CORS|\/auth\/v1\//.test(m.text()))diagnostics.push({consoleError:m.text()});});
  p.on('pageerror',e=>diagnostics.push({pageError:e.message}));
  await p.goto(base+'/account');diagnostics.push({cookieFlags:(await signed.cookies()).map(({name,secure,httpOnly,path})=>({name,secure,httpOnly,path}))});await p.getByRole('button',{name:'Sign out',exact:true}).click();await p.waitForURL('**/auth');
  const denied=await signed.request.get(base+'/account',{maxRedirects:0});assert.equal(denied.status(),307);assert.match(denied.headers().location,/\/auth/);assert.equal((await api(signed)).status,401);
  assert.equal((await signed.request.get(base+'/api/member-profile',{headers:{Authorization:'Bearer '+oldToken}})).status(),401);
  assert.equal((await db.query('select count(*)::int n from auth.sessions where user_id=$1',[members[2].id])).rows[0].n,0);
 });
}catch(error){failure=error;console.error(error.stack);for(const c of contexts)for(const p of c.pages())diagnostics.push({url:p.url(),alert:await p.getByRole('alert').allTextContents()});console.error(JSON.stringify(diagnostics));await contexts.at(-1)?.pages()[0]?.screenshot({path:path.join(evidence,'p6-failure.png'),fullPage:true}).catch(()=>{});}
finally{
 for(const c of contexts)await c.close();await browser.close();
 for(const m of members){const assets=(await db.query('select storage_key from member_profile.assets where owner_id=$1',[m.id])).rows;if(assets.length)assert.ifError((await admin.storage.from('profile-media').remove(assets.map(a=>a.storage_key))).error);assert.ifError((await admin.auth.admin.deleteUser(m.id)).error);}
 await db.end();await fs.writeFile(path.join(evidence,'p6-browser-results-20261014.json'),JSON.stringify({date:'2026-10-14',passed:!failure,checks,privacyDataset,responses,diagnostics,...(failure?{failure:failure.message}:{})},null,2)+'\n');
}
if(failure)process.exitCode=1;
