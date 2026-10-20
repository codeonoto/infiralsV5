// P7 preparation only: disposable real services, never hosted credentials.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import pg from 'pg';
import sharp from 'sharp';

const base=process.env.P3_API_TEST_URL, authURL=process.env.P2_SUPABASE_TEST_URL, off=process.env.P4_FEATURE_OFF_URL;
assert.equal(process.env.P2_DISPOSABLE_TEST_WRITES,'yes');
for(const value of [base,off,authURL,process.env.P2_SUPABASE_TEST_DB_URL,process.env.P3_ADAPTER_TEST_DB_URL]) assert.equal(new URL(value).hostname,'127.0.0.1');
const {chromium}=await import(pathToFileURL(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({channel:'msedge',headless:true});
const admin=createClient(authURL,process.env.P2_SUPABASE_TEST_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const db=new pg.Client({connectionString:process.env.P2_SUPABASE_TEST_DB_URL}); await db.connect();
const adapter=new pg.Client({connectionString:process.env.P3_ADAPTER_TEST_DB_URL}); await adapter.connect();
const checks=[],users=[],contexts=[]; let failure,asset;
async function checked(name,fn) {await fn();checks.push({name,status:'PASS',scope:'Disposable Next/Edge/Auth/PostgreSQL/PostgREST/Storage only'});console.log('PASS',name);}
async function member() {
  const username='p7_'+randomUUID().replaceAll('-','').slice(0,12),email=username+'@example.invalid',password=randomUUID()+'Ab1!';
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(created.error);users.push(created.data.user.id);
  let cookies=[];
  const client=createServerClient(authURL,process.env.P2_SUPABASE_TEST_ANON_KEY,{cookies:{getAll:()=>cookies,setAll:values=>{cookies=values;}}});
  const login=await client.auth.signInWithPassword({email,password});assert.ifError(login.error);
  const context=await browser.newContext();contexts.push(context);
  await context.addCookies(cookies.filter(c=>c.value).map(({name,value})=>({name,value,url:base,sameSite:'Lax'})));
  return {id:created.data.user.id,username,email,context,token:login.data.session.access_token};
}
async function rpc(name,token) {
  return fetch(authURL+'/rest/v1/rpc/get_member_overview',{method:'POST',headers:{apikey:process.env.P2_SUPABASE_TEST_ANON_KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({username:name})});
}
try {
  const a=await member();
  await checked('Feature-off preserves real password Auth, onboarding POST and private account',async()=>{
    const r=await a.context.request.post(off+'/account/profile',{headers:{Origin:off},data:{username:a.username,termsAccepted:true,marketingOptIn:false}});assert.equal(r.status(),200,await r.text());
    const page=await a.context.newPage();assert.equal((await page.goto(off+'/account')).status(),200);assert.ok((await page.locator('main').innerText()).includes(a.email));
    assert.equal((await a.context.request.get(off+'/auth')).status(),200);
  });
  const own=await a.context.request.get(base+'/api/member-profile');assert.equal(own.status(),200);const initial=await own.json();
  await checked('DOB purpose icon supports desktop hover/click/keyboard and mobile tap with existing themed popover',async()=>{
    const page=await a.context.newPage();
    await page.setViewportSize({width:1440,height:900});await page.goto(base+'/account/profile/edit');
    await page.getByRole('button',{name:'Public profile',exact:true}).first().waitFor();
    const cookie=page.getByRole('button',{name:'Dismiss cookie notice',exact:true});if(await cookie.isVisible())await cookie.click();
    await page.getByRole('button',{name:'Public profile',exact:true}).first().click();
    for(const viewport of [{width:1440,height:900},{width:320,height:780}]) {
      await page.setViewportSize(viewport);
      const help=page.getByRole('button',{name:'Why date of birth is required',exact:true});
      if(viewport.width===1440)await help.hover();else await help.click();
      const notice=page.getByRole('dialog',{name:'Why date of birth is required',exact:true});await notice.waitFor({state:'visible'});
      assert.ok((await notice.innerText()).includes('Required and private'));
      assert.ok((await notice.innerText()).includes('Those services are not connected yet'));
      assert.equal(await notice.evaluate(node=>getComputedStyle(node).backdropFilter),'blur(28px)');
      assert.equal(await notice.getByRole('link').getAttribute('href'),'/privacy#member-profiles');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(viewport.width===320)await notice.screenshot({path:'docs/accounts/profile/evidence/p7-dob-help-320-20261014.png'});
      await page.keyboard.press('Escape');await notice.waitFor({state:'hidden'});
      await help.focus();await page.keyboard.press('Enter');await notice.waitFor({state:'visible'});await page.keyboard.press('Escape');
    }
    for(const route of ['/privacy','/terms']) {
      assert.equal((await page.goto(base+route)).status(),200);
      const section=await page.locator('#member-profiles').innerText();
      assert.match(section,/date of birth/i);assert.match(section,/not (currently )?connected|not connected/i);
    }
    await page.close();
  });
  const buffer=await sharp({create:{width:32,height:32,channels:4,background:'#22aa66'}}).png().toBuffer();
  const upload=await a.context.request.post(base+'/api/member-profile/assets',{headers:{Origin:base},multipart:{file:{name:'p7.png',mimeType:'image/png',buffer},kind:'avatar',crop:'null',requestKey:randomUUID()}});assert.equal(upload.status(),200,await upload.text());asset=await upload.json();
  if((await db.query("select to_regprocedure('member_profile.finalize_asset_before_actual_charge(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid)') is not null present")).rows[0].present) {
    await checked('Prepared capacity migration charges actual uploaded bytes after real Storage success',async()=>{
      const row=(await db.query('select reserved_bytes,output_bytes,status from member_profile.assets where id=$1',[asset.assetId])).rows[0];
      assert.equal(row.status,'ready');assert.equal(row.reserved_bytes,row.output_bytes);assert.ok(Number(row.output_bytes)<1048576);
      assert.equal((await db.query("select has_function_privilege('service_role','member_profile.finalize_asset_before_actual_charge(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid)','execute') allowed")).rows[0].allowed,false);
    });
  }
  const saveKey=randomUUID();
  const saved=await a.context.request.patch(base+'/api/member-profile',{headers:{Origin:base},data:{contractVersion:'member-profile-v2',profile:{...initial.profile,displayName:'P7 synthetic owner',dob:'2000-01-01',firstName:'P7_PRIVATE_NAME',avatarAssetId:asset.assetId,avatarPreference:'custom'},expectedRevision:initial.profileRevision,requestKey:saveKey}});assert.equal(saved.status(),200,await saved.text());
  const renamed='p7_'+randomUUID().replaceAll('-','').slice(0,12);
  const rename=await a.context.request.post(base+'/api/member-profile/username',{headers:{Origin:base},data:{username:renamed,expectedUsername:a.username,requestKey:randomUUID()}});assert.equal(rename.status(),200,await rename.text());a.username=renamed;
  await checked('Enabled candidate persists safe visitor and attached media; no-store and noindex',async()=>{
    const publicResponse=await fetch(base+'/api/member-profile/public/'+a.username);assert.equal(publicResponse.status,200);const text=await publicResponse.text();assert.ok(!text.includes('P7_PRIVATE_NAME'));assert.ok(!text.includes(a.id));assert.match(publicResponse.headers.get('cache-control'),/no-store/);
    const page=await browser.newPage();const r=await page.goto(base+'/u/'+a.username);assert.equal(r.status(),200);assert.match(r.headers()['x-robots-tag'],/noindex/);await page.getByRole('button',{name:'Share profile',exact:true}).waitFor();await page.close();
    assert.equal((await fetch(base+'/api/profile-media/'+asset.assetId)).status,200);
  });
  await checked('Region suggestions require selection, canonical Save/reload, and reject street addresses through API and SQL',async()=>{
    const page=await a.context.newPage();await page.goto(base+'/account/profile/edit');await page.getByRole('button',{name:'Public profile',exact:true}).first().click();
    const field=page.locator('#public-profile-location');await field.fill('12 Example Road Bhopal');
    const bhopal=page.getByRole('option',{name:'Bhopal, Madhya Pradesh, India',exact:true});await bhopal.waitFor();
    await bhopal.click();assert.equal(await field.inputValue(),'Bhopal, Madhya Pradesh, India');
    const saving=page.waitForResponse(response=>response.url()===base+'/api/member-profile'&&response.request().method()==='PATCH');
    await page.getByRole('button',{name:'Save profile',exact:true}).click();assert.equal((await saving).status(),200);
    await page.reload();await page.getByRole('button',{name:'Public profile',exact:true}).first().click();assert.equal(await field.inputValue(),'Bhopal, Madhya Pradesh, India');
    await field.fill('mp');await page.getByRole('option',{name:'Madhya Pradesh, India',exact:true}).waitFor();await field.press('ArrowDown');await field.press('Enter');assert.equal(await field.inputValue(),'Madhya Pradesh, India');
    await field.fill('123 Unknown Street');await page.getByRole('button',{name:'Save profile',exact:true}).click();assert.equal(await field.inputValue(),'123 Unknown Street');
    const toast=page.locator('[data-feedback=error]');await toast.waitFor({state:'visible'});assert.equal(await toast.evaluate(node=>getComputedStyle(node).backdropFilter),'blur(28px)');await toast.screenshot({path:'docs/accounts/profile/evidence/p7-profile-toast-blur-20261014.png'});
    await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await field.inputValue(),'Bhopal, Madhya Pradesh, India');
    const current=await (await a.context.request.get(base+'/api/member-profile')).json();
    const bad=await a.context.request.patch(base+'/api/member-profile',{headers:{Origin:base},data:{contractVersion:'member-profile-v2',profile:{...current.profile,location:'123 Example Road'},expectedRevision:current.profileRevision,requestKey:randomUUID()}});assert.equal(bad.status(),400);
    await assert.rejects(db.query('select member_profile.normalize_profile($1::jsonb,$2,true)',[JSON.stringify({...current.profile,location:'123 Example Road'}),a.id]),e=>e.message==='FIELD_INVALID');
    assert.equal((await (await a.context.request.get(base+'/api/member-profile')).json()).profile.location,'Bhopal, Madhya Pradesh, India');
    assert.equal((await a.context.request.post(base+'/api/dev/profile-regions',{headers:{Origin:base},data:{query:'mp'}})).status(),404);
    assert.equal((await a.context.request.post(off+'/api/member-profile/regions',{headers:{Origin:off},data:{query:'mp'}})).status(),404);
    assert.equal((await fetch(base+'/api/member-profile/regions',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({query:'mp'})})).status,401);
    assert.equal((await a.context.request.post(base+'/api/member-profile/regions',{headers:{Origin:'https://invalid.example'},data:{query:'mp'}})).status(),403);
    const touch=await browser.newContext({viewport:{width:320,height:780},hasTouch:true,isMobile:true});contexts.push(touch);await touch.addCookies(await a.context.cookies());
    const mobile=await touch.newPage();await mobile.goto(base+'/account/profile/edit');
    const cookie=mobile.getByRole('button',{name:'Dismiss cookie notice',exact:true});if(await cookie.isVisible())await cookie.tap();
    await mobile.getByRole('button',{name:'Next navigation icons',exact:true}).tap();await mobile.getByRole('button',{name:'Mobile Profile',exact:true}).tap();
    await mobile.getByRole('button',{name:'Why date of birth is required',exact:true}).tap();const help=mobile.getByRole('dialog',{name:'Why date of birth is required',exact:true});await help.waitFor({state:'visible'});
    await help.screenshot({path:'docs/accounts/profile/evidence/p7-dob-help-touch-20261014.png'});await mobile.getByRole('heading',{name:'Profile',exact:true}).tap();await help.waitFor({state:'hidden'});
    const mobileField=mobile.locator('#public-profile-location');await mobileField.fill('mp');const state=mobile.getByRole('option',{name:'Madhya Pradesh, India',exact:true});await state.waitFor();await mobile.getByRole('listbox',{name:'Region suggestions'}).screenshot({path:'docs/accounts/profile/evidence/p7-region-touch-20261014.png'});await state.tap();assert.equal(await mobileField.inputValue(),'Madhya Pradesh, India');
    assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await touch.close();
    await page.close();
  });
  await checked('Feature-off denies all profile API families and media; editor exposes no private fields',async()=>{
    const paths=['','/public/'+a.username,'/public/'+a.username+'/relationship','/library','/preferences','/groups','/friends','/catalog'];
    for(const part of paths) {const r=await a.context.request.get(off+'/api/member-profile'+part);assert.equal(r.status(),404);assert.match(r.headers()['cache-control'],/no-store/);}
    for(const [part,method] of [['','PATCH'],['/preview','POST'],['/assets','POST'],['/assets','DELETE'],['/username','POST'],['/connections/steam/start','POST'],['/public/'+a.username+'/friend','POST']]) {
      assert.equal((await a.context.request.fetch(off+'/api/member-profile'+part,{method,headers:{Origin:off},data:{}})).status(),404);
    }
    assert.equal((await fetch(off+'/api/profile-media/'+asset.assetId)).status,404);
    assert.equal((await fetch(off+'/u/'+a.username)).status,404);
    const page=await a.context.newPage();await page.goto(off+'/account/profile/edit');const main=await page.locator('main').innerText();assert.ok(!main.includes('P7_PRIVATE_NAME'));assert.equal(await page.locator('#public-profile-bio').count(),0);await page.close();
  });
  await checked('Application flag is NOT a direct database/RPC kill switch',async()=>{
    for(const token of [null,a.token]) {const r=await rpc(a.username,token);assert.equal(r.status,200);assert.equal((await r.json()).displayName,'P7 synthetic owner');}
    const role=(await db.query("select rolsuper,rolbypassrls,rolinherit from pg_roles where rolname='profile_p3_adapter'")).rows[0];assert.deepEqual(role,{rolsuper:false,rolbypassrls:false,rolinherit:false});
    assert.equal((await db.query("select has_function_privilege('authenticated','member_profile.save_profile(jsonb,bigint,uuid)','execute') allowed")).rows[0].allowed,true);
  });
  await checked('Independent database release hold closes public RPC/media/owner operations while onboarding remains usable',async()=>{
    await db.query('update member_profile.release_settings set enabled=false where singleton');
    try {
      assert.equal(await (await rpc(a.username)).json(),null);
      assert.equal((await fetch(base+'/api/profile-media/'+asset.assetId)).status,404);
      assert.equal((await a.context.request.get(base+'/api/member-profile')).status(),404);
      assert.equal((await a.context.request.post(base+'/api/member-profile/regions',{headers:{Origin:base},data:{query:'mp'}})).status(),404);
      const c=await member();const r=await c.context.request.post(off+'/account/profile',{headers:{Origin:off},data:{username:c.username,termsAccepted:true,marketingOptIn:false}});assert.equal(r.status(),200,await r.text());
      assert.equal((await c.context.request.get(off+'/account')).status(),200);
    } finally {await db.query('update member_profile.release_settings set enabled=true where singleton');}
  });
  await checked('Calendar-only DOB policy accepts age 10, 15 and 19 through SQL, API and editor without exposing DOB',async()=>{
    const read=await a.context.request.get(base+'/api/member-profile');const current=await read.json();
    const today=new Date().toISOString().slice(0,10);
    for(const years of [10,15,19]) {
      const dob=(Number(today.slice(0,4))-years)+today.slice(4);
      assert.equal((await db.query('select member_profile.normalize_profile($1::jsonb,$2,true) data',[JSON.stringify({...current.profile,dob}),a.id])).rows[0].data.dob,dob);
      const m=await member();
      const onboarding=await m.context.request.post(off+'/account/profile',{headers:{Origin:off},data:{username:m.username,termsAccepted:true,marketingOptIn:false}});assert.equal(onboarding.status(),200);
      const draft=await (await m.context.request.get(base+'/api/member-profile')).json();
      const created=await m.context.request.patch(base+'/api/member-profile',{headers:{Origin:base},data:{contractVersion:'member-profile-v2',profile:{...draft.profile,displayName:'Calendar policy fixture',dob},expectedRevision:draft.profileRevision,requestKey:randomUUID()}});assert.equal(created.status(),200,await created.text());
      const page=await m.context.newPage();await page.goto(base+'/account/profile/edit');await page.getByRole('button',{name:'Public profile',exact:true}).first().click();await page.locator('#public-profile-name').fill('Calendar policy saved');
      const saving=page.waitForResponse(response=>response.url()===base+'/api/member-profile'&&response.request().method()==='PATCH');await page.getByRole('button',{name:'Save profile',exact:true}).click();assert.equal((await saving).status(),200);
      const visitor=await m.context.request.get(base+'/api/member-profile/public/'+m.username);assert.equal(visitor.status(),200);assert.equal((await visitor.text()).includes(dob),false);
      assert.equal((await (await m.context.request.get(base+'/api/member-profile')).json()).profile.dob,dob);await page.close();
    }
    for(const dob of ['', '0000-01-01', '2019-02-29', '9999-01-01']) {
      await assert.rejects(db.query('select member_profile.normalize_profile($1::jsonb,$2,true)',[JSON.stringify({...current.profile,dob}),a.id]));
      const bad=await a.context.request.patch(base+'/api/member-profile',{headers:{Origin:base},data:{contractVersion:'member-profile-v2',profile:{...current.profile,dob},expectedRevision:current.profileRevision,requestKey:randomUUID()}});assert.equal(bad.status(),400);
    }
    const change=await a.context.request.patch(base+'/api/member-profile',{headers:{Origin:base},data:{contractVersion:'member-profile-v2',profile:{...current.profile,dob:'2016-01-01'},expectedRevision:current.profileRevision,requestKey:randomUUID()}});assert.equal(change.status(),400);
    assert.equal((await (await a.context.request.get(base+'/api/member-profile')).json()).profile.dob,current.profile.dob);
    assert.equal((await db.query("select has_function_privilege('authenticated','member_profile.normalize_profile_before_regions(jsonb,uuid,boolean)','EXECUTE') permitted")).rows[0].permitted,false);
  });
  await checked('Concurrent public admission and monthly media egress caps fail closed without corrupting profile state',async()=>{
    const settings=(await db.query('select public_requests_hour,egress_bytes_month from member_profile.release_settings where singleton')).rows[0];
    const publicCounter=(await db.query("select used from member_profile.release_counters where kind='public' and window_start=date_trunc('hour',now())")).rows[0]?.used??0;
    const egress=(await db.query("select used from member_profile.release_counters where kind='egress' and window_start=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC'")).rows[0]?.used??0;
    const bytes=(await db.query('select output_bytes from member_profile.assets where id=$1',[asset.assetId])).rows[0].output_bytes;
    try {
      await db.query('update member_profile.release_settings set public_requests_hour=$1,egress_bytes_month=$2 where singleton',[Number(publicCounter)+1,Number(egress)+Number(bytes)]);
      const results=await Promise.all([fetch(base+'/api/member-profile/public/'+a.username),fetch(base+'/api/member-profile/public/'+a.username)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,429]);
      assert.equal((await fetch(base+'/api/profile-media/'+asset.assetId)).status,200);assert.equal((await fetch(base+'/api/profile-media/'+asset.assetId)).status,429);
    } finally {await db.query('update member_profile.release_settings set public_requests_hour=$1,egress_bytes_month=$2 where singleton',[settings.public_requests_hour,settings.egress_bytes_month]);}
  });
  await checked('Receipt/data capacity preserves atomicity; inactive-owner cleanup claims only unattached objects',async()=>{
    const current=await (await a.context.request.get(base+'/api/member-profile')).json();const settings=(await db.query('select private_data_bytes from member_profile.release_settings where singleton')).rows[0];
    const used=(await db.query("select used from member_profile.release_counters where kind='private-bytes'")).rows[0].used;
    try {
      await db.query('update member_profile.release_settings set private_data_bytes=$1 where singleton',[Number(used)]);
      const r=await a.context.request.patch(base+'/api/member-profile',{headers:{Origin:base},data:{contractVersion:'member-profile-v2',profile:{...current.profile,bio:'MUST_NOT_SAVE_AT_CAP'},expectedRevision:current.profileRevision,requestKey:randomUUID()}});assert.equal(r.status(),429);
      assert.equal((await (await a.context.request.get(base+'/api/member-profile')).json()).profileRevision,current.profileRevision);
    } finally {await db.query('update member_profile.release_settings set private_data_bytes=$1 where singleton',[settings.private_data_bytes]);}
    const c=await member();assert.equal((await c.context.request.post(base+'/account/profile',{headers:{Origin:base},data:{username:c.username,termsAccepted:true,marketingOptIn:false}})).status(),200);
    const staged=await c.context.request.post(base+'/api/member-profile/assets',{headers:{Origin:base},multipart:{file:{name:'cleanup.png',mimeType:'image/png',buffer},kind:'avatar',crop:'null',requestKey:randomUUID()}});assert.equal(staged.status(),200);const stagedId=(await staged.json()).assetId;
    await db.query("update member_profile.assets set expires_at=now()-interval '1 minute' where id=$1",[stagedId]);await db.query('update member_profile.state set available=false where owner_id=$1',[c.id]);
    await db.query('update member_profile.release_settings set maintenance_enabled=true where singleton');
    try {
      assert.equal((await db.query('select member_profile.operator_claim_cleanup($1) key',[asset.assetId])).rows[0].key,null);
      const key=(await db.query('select member_profile.operator_claim_cleanup($1) key',[stagedId])).rows[0].key;assert.ok(key);
      assert.ifError((await admin.storage.from('profile-media').remove([key])).error);
      assert.equal((await db.query('select member_profile.operator_ack_cleanup($1) done',[stagedId])).rows[0].done,true);
      assert.equal((await db.query('select status from member_profile.assets where id=$1',[stagedId])).rows[0].status,'deleted');
      for(const role of ['anon','authenticated'])assert.equal((await db.query("select has_function_privilege($1,'member_profile.operator_claim_cleanup(uuid)','execute') allowed",[role])).rows[0].allowed,false);
    } finally {await db.query('update member_profile.release_settings set maintenance_enabled=false where singleton');}
  });
  await checked('Transactional recovery rehearsal denies projection/media/functions and preserves rows/receipts/reservations/onboarding',async()=>{
    const snapshot=async()=> (await db.query(`select (select count(*) from member_profile.content)::int content,(select count(*) from member_profile.assets)::int assets,(select count(*) from member_profile.operations)::int operations,(select count(*) from member_profile.http_receipts)::int receipts,(select count(*) from member_profile.username_reservations)::int reservations`)).rows[0];
    const before=await snapshot();
    for(const count of Object.values(before))assert.ok(count>0,'Recovery dataset must actually contain each preserved collection');
    await db.query('begin');
    try {
      await db.query('revoke all on function public.get_member_overview(text) from public,anon,authenticated,service_role; revoke usage on schema member_profile from anon,authenticated,service_role; revoke execute on all functions in schema member_profile from public,anon,authenticated,service_role;');
      for(const role of ['anon','authenticated','service_role']) {
        const result=(await db.query("select has_function_privilege($1,'public.get_member_overview(text)','execute') projection,has_function_privilege($1,'member_profile.authorize_media(uuid)','execute') media,has_schema_privilege($1,'member_profile','usage') schema",[role])).rows[0];assert.deepEqual(result,{projection:false,media:false,schema:false});
      }
      await db.query('savepoint denial');await db.query('set local role anon');await assert.rejects(db.query('select public.get_member_overview($1)',[a.username]),e=>e.code==='42501');await db.query('rollback to savepoint denial');
      await db.query('set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[a.id]);assert.equal((await db.query('select username from public.account_profiles where user_id=$1',[a.id])).rows[0].username,a.username);await db.query('reset role');
      assert.deepEqual(await snapshot(),before);
    } finally {await db.query('rollback');}
    assert.deepEqual(await snapshot(),before);assert.equal((await rpc(a.username)).status,200);
    await adapter.query('begin');await adapter.query('set local role authenticated');await adapter.query("select set_config('request.jwt.claim.sub',$1,true)",[a.id]);assert.equal((await adapter.query('select username from public.account_profiles where user_id=$1',[a.id])).rows[0].username,a.username);await adapter.query('rollback');
  });
  await checked('Unavailable restriction survives frontend feature toggle; same receipt and media remain intact',async()=>{
    await db.query('update member_profile.state set available=false where owner_id=$1',[a.id]);
    assert.equal(await (await rpc(a.username)).json(),null);assert.equal((await fetch(base+'/api/profile-media/'+asset.assetId)).status,404);assert.equal((await fetch(base+'/api/member-profile/public/'+a.username)).status,404);
    assert.equal((await db.query('select count(*)::int n from member_profile.http_receipts where owner_id=$1 and request_key=$2',[a.id,saveKey])).rows[0].n,1);
    assert.equal((await db.query('select count(*)::int n from member_profile.assets where id=$1',[asset.assetId])).rows[0].n,1);
    const storageKey=(await db.query('select storage_key from member_profile.assets where id=$1',[asset.assetId])).rows[0].storage_key;
    assert.ifError((await admin.storage.from('profile-media').download(storageKey)).error);
    assert.equal((await a.context.request.get(off+'/account')).status(),200);
    // No restoration of the unavailable profile or a previous public snapshot.
  });
} catch(error) {failure=error;console.error(error.stack);}
finally {
  await adapter.end();
  if(asset) {const row=(await db.query('select storage_key from member_profile.assets where id=$1',[asset.assetId])).rows[0];if(row) assert.ifError((await admin.storage.from('profile-media').remove([row.storage_key])).error);}
  for(const id of users) assert.ifError((await admin.auth.admin.deleteUser(id)).error);
  await db.end();await browser.close();
  await fs.writeFile('docs/accounts/profile/evidence/p7-smoke-results-20261014.json',JSON.stringify({date:'2026-10-14',phase:'P7 preparation',passed:!failure,origin:base,featureOffOrigin:off,checks,injections:'Test-only moderation approval and synthetic budgets; disposable Auth CAPTCHA disabled. Real Auth/SQL/Storage. Grant rehearsal is a rolled-back SQL transaction, not hosted recovery.',...(failure?{failure:failure.message}:{})},null,2)+'\n');
}
if(failure)throw failure;
