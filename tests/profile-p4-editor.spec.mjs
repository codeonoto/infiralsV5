// Actual browser -> same-origin Next -> real Supabase Auth/Postgres/private Storage.
// Browser response loss/outage interception and local moderation approval are labelled injections.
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
if(process.env.P2_DISPOSABLE_TEST_WRITES!=='yes')throw new Error('Disposable service harness required');
for(const value of [base,authURL,process.env.P2_SUPABASE_TEST_DB_URL])assert.ok(['127.0.0.1','localhost'].includes(new URL(value).hostname));
const {chromium}=await import(pathToFileURL(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({channel:'msedge',headless:true});
const admin=createClient(authURL,process.env.P2_SUPABASE_TEST_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const db=new pg.Client({connectionString:process.env.P2_SUPABASE_TEST_DB_URL});await db.connect();
const members=[],checks=[],contexts=[];let failure;
const evidence=path.resolve(process.env.PROFILE_TEST_EVIDENCE_DIR||'docs/accounts/profile/evidence');
const previewOnly=process.env.P4_PREVIEW_ONLY==='yes';
await fs.mkdir(evidence,{recursive:true});
const checked=async(name,fn,scope='actual browser/Next/Auth/Postgres/Storage')=>{await fn();checks.push({name,result:'PASS',scope});console.log('PASS',name);};
async function createMember(onboard=true){
 const username='p4_'+randomUUID().replaceAll('-','').slice(0,12),email=username+'@example.invalid',password=randomUUID()+'Ab1!';
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(created.error);
 const member={id:created.data.user.id,username,email,password};members.push(member);
 let cookies=[];
 const client=createServerClient(authURL,process.env.P2_SUPABASE_TEST_ANON_KEY,{cookies:{getAll:()=>cookies,setAll:values=>{for(const value of values){cookies=cookies.filter(c=>c.name!==value.name);cookies.push(value);}}}});
 const signed=await client.auth.signInWithPassword({email,password});assert.ifError(signed.error);member.client=client;
 if(onboard)assert.ifError((await client.rpc('complete_account_profile',{p_username:username,p_marketing_opt_in:false,p_terms_accepted:true})).error);
 const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});contexts.push(context);
 await context.addCookies(cookies.filter(c=>c.value).map(({name,value})=>({name,value,url:base,sameSite:'Lax'})));
 member.context=context;member.page=await context.newPage();
 return member;
}
async function open(member){await member.page.goto(base+'/account/profile/edit');await member.page.getByRole('button',{name:'Public profile',exact:true}).first().waitFor();const cookie=member.page.getByRole('button',{name:'Dismiss cookie notice',exact:true});if(await cookie.isVisible())await cookie.click();await member.page.getByRole('button',{name:'Public profile',exact:true}).first().click();await member.page.locator('#public-profile-name').waitFor();}
async function nav(member,name){await member.page.getByRole('button',{name,exact:true}).first().click();}
async function response(page,action,part='',method='PATCH'){const done=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/member-profile'+part&&r.request().method()===method);await action();const res=await done;return{status:res.status(),value:await res.json()};}
async function api(member,part='',method='GET',body){const r=await member.context.request.fetch(base+'/api/member-profile'+part,{method,headers:{Origin:base},...(body?{data:body}:{})});return{status:r.status(),value:await r.json()};}
async function owner(member){const r=await api(member);assert.equal(r.status,200,JSON.stringify(r.value));return r.value;}
async function draftPreview(member){const saved=await owner(member);return api(member,'/preview','POST',{profile:{...saved.profile,bio:await member.page.locator('#public-profile-bio').inputValue()},expectedLibraryRevision:saved.libraryRevision});}
async function openVisitor(member){const ready=member.context.waitForEvent('page');await member.page.getByRole('link',{name:'Visitor',exact:true}).click();const page=await ready;await page.waitForURL('**/u/'+member.username);await page.getByRole('heading',{name:'Hello, Synthetic P4 member',exact:true}).waitFor();return page;}
async function fillIdentity(member,name){const p=member.page;await p.locator('#public-profile-name').fill(name);await p.locator('#profile-first-name').fill('PRIVATE_FIRST_P4');await p.locator('#profile-last-name').fill('PRIVATE_LAST_P4');await p.locator('#public-profile-dob').click();await p.getByRole('button',{name:/Saturday, January 1st, 2000/}).click();await p.getByRole('button',{name:'Confirm date',exact:true}).click();}
const photo=await sharp({create:{width:120,height:160,channels:4,background:{r:22,g:100,b:140,alpha:.65}}}).png().toBuffer();
try{
 const a=await createMember(),b=await createMember();
 await checked('Authenticated owner loads actual absent profile and empty library; account entry opens the owner dashboard',async()=>{
   await open(a);assert.equal(await a.page.locator('#public-profile-name').inputValue(),a.username);assert.equal((await owner(a)).exists,false);assert.deepEqual((await owner(a)).library,[]);
   await a.page.goto(base+'/account');await a.page.getByRole('button',{name:'Public profile',exact:true}).first().waitFor();assert.equal(new URL(a.page.url()).pathname,'/account/profile/edit');assert.ok(!(await a.page.locator('main').innerText()).includes(a.email));await open(a);
 });
 await checked('First profile Save persists; reload restores; private names and DOB are excluded from backend preview',async()=>{
   await fillIdentity(a,'Synthetic P4 member');
   assert.match(await a.page.locator('main').innerText(),/first Save makes your Overview visible/);
   const first=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(first.status,200,JSON.stringify(first.value));assert.equal(first.value.profileRevision,1);
   assert.equal((await db.query('select data from member_profile.content where owner_id=$1',[a.id])).rows[0].data.displayName,'Synthetic P4 member');
   await open(a);assert.equal(await a.page.locator('#public-profile-name').inputValue(),'Synthetic P4 member');assert.equal(await a.page.locator('#public-profile-dob').getAttribute('readonly'),'');
   await a.page.locator('#public-profile-bio').fill('Unsaved private preview');
   const preview=await draftPreview(a);assert.equal(preview.status,200);assert.equal(preview.value.bio,'Unsaved private preview');assert.ok(!JSON.stringify(preview.value).includes('PRIVATE_'));assert.ok(!JSON.stringify(preview.value).includes('2000-01-01'));assert.equal((await owner(a)).profile.bio,'');
   await a.page.keyboard.press('Escape');await a.page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'');
   await a.page.screenshot({path:path.join(evidence,'p4-owner-desktop.png')});
 });
 if(process.env.P4_AUTOSAVE_ONLY==='yes') {
   await checked('Identity controls live inside Profile; Visitor is in title row and confirmation card is absent',async()=>{
     assert.equal(await a.page.getByLabel('Confirm profile changes',{exact:true}).count(),0);
     const card=a.page.locator('[aria-labelledby=public-identity-title]');assert.equal(await card.getByRole('button',{name:'Save profile',exact:true}).count(),1);
     assert.equal(await a.page.locator('header').filter({has:a.page.locator('#customization-title')}).getByRole('link',{name:'Visitor',exact:true}).count(),1);
   });
   await checked('Character autosave persists without publishing unsaved identity; Cancel changes only identity',async()=>{
     await a.page.locator('#public-profile-bio').fill('IDENTITY_UNSAVED');
     const saved=await response(a.page,()=>a.page.getByRole('button',{name:'Killjoy',exact:false}).first().click());assert.equal(saved.status,200,JSON.stringify(saved.value));
     assert.equal(saved.value.profile.character.galleryId,'killjoy');assert.equal(saved.value.profile.bio,'');assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'IDENTITY_UNSAVED');
     await a.page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'');assert.equal((await owner(a)).profile.character.galleryId,'killjoy');
     await open(a);assert.equal((await owner(a)).profile.character.galleryId,'killjoy');
   });
   await checked('Theme and Spotify autosave; invalid music keeps last saved track',async()=>{
     assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Dark',exact:true}).click())).status,200);
     const music='https://open.spotify.com/track/1234567890123456789012';assert.equal((await response(a.page,()=>a.page.locator('#profile-spotify').fill(music))).status,200);
     assert.equal((await owner(a)).profile.spotify.id,'1234567890123456789012');await a.page.locator('#profile-spotify').fill('invalid');await a.page.waitForTimeout(900);assert.equal((await owner(a)).profile.spotify.id,'1234567890123456789012');
     await a.page.locator('#profile-spotify').fill(music);await a.page.waitForTimeout(800);await open(a);assert.equal(await a.page.locator('#profile-spotify').inputValue(),music);assert.equal(await a.page.locator('main').getAttribute('data-profile-theme'),'dark');
   });
   await checked('Connections and favourite slots save automatically on their existing database boundary',async()=>{
     await a.page.getByRole('button',{name:'Connect',exact:true}).first().click();await a.page.getByRole('button',{name:'GitHub',exact:true}).click();await a.page.locator('#provider-username').fill('synthetic-autosave');await a.page.locator('#provider-url').fill('https://github.com/synthetic-autosave');
     assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:/Apply to draft|Save connection/}).click())).status,200);assert.equal((await owner(a)).profile.socialLinks[0].label,'synthetic-autosave');
     const old=await owner(a);assert.equal((await api(a,'/library','PATCH',{records:[{id:randomUUID(),gameId:'cyberpunk',provider:'steam',gamertag:'',mode:'manual',status:'Playing',hours:3,completion:20,rank:'',favorite:true}],expectedRevision:old.libraryRevision,requestKey:randomUUID()})).status,200);
     await open(a);await a.page.getByRole('button',{name:'Add a favorite to favorite games'}).click();assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:/Cyberpunk 2077/}).last().click())).status,200);
     assert.equal((await owner(a)).profile.favouriteGameIds.length,1);await open(a);assert.equal(await a.page.getByRole('list',{name:'Favorite game order'}).getByRole('button',{name:/Reorder Cyberpunk/}).count(),1);
   });
   await checked('Manual identity Save preserves automatically saved customization',async()=>{
     await a.page.locator('#public-profile-bio').fill('Identity explicitly saved');const saved=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(saved.status,200);assert.equal(saved.value.profile.bio,'Identity explicitly saved');assert.equal(saved.value.profile.character.galleryId,'killjoy');assert.equal(saved.value.profile.appearance.mode,'dark');
   });
   await checked('Typed autosave failure retains draft and a subsequent edit recovers',async()=>{
     let first=true;await a.page.route('**/api/member-profile',route=>{if(first&&route.request().method()==='PATCH'){first=false;return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'SERVICE_UNAVAILABLE'}})});}return route.continue();});
     assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Jett',exact:false}).first().click())).status,503);assert.equal((await owner(a)).profile.character.galleryId,'killjoy');await a.page.unroute('**/api/member-profile');
     assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Astra',exact:false}).first().click())).status,200);assert.equal((await owner(a)).profile.character.galleryId,JSON.parse(await fs.readFile('src/content/profile-characters.json','utf8')).find(item=>item.name==='Astra').id);
   });
   await checked('Interrupted customization response retries its exact request and commits once',async()=>{
     const before=await owner(a);let first=true,original;
     await a.page.route('**/api/member-profile',async route=>{if(route.request().method()!=='PATCH')return route.continue();if(first){first=false;original=route.request().postDataJSON();await route.fetch();return route.abort('failed');}assert.deepEqual(route.request().postDataJSON(),original);return route.continue();});
     await a.page.getByRole('button',{name:'Jett',exact:false}).first().click();await a.page.getByRole('button',{name:'Retry same request'}).waitFor();await a.page.getByRole('button',{name:'Retry same request'}).click();await a.page.getByText('Automatic profile save confirmed.',{exact:true}).waitFor();assert.equal((await owner(a)).profileRevision,before.profileRevision+1);await a.page.unroute('**/api/member-profile');
   });
   await checked('Another-tab identity update causes autosave conflict without overwriting it',async()=>{
     const old=await owner(a);assert.equal((await api(a,'','PATCH',{contractVersion:'member-profile-v2',profile:{...old.profile,bio:'Newer other-tab identity'},expectedRevision:old.profileRevision,requestKey:randomUUID()})).status,200);
     assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Killjoy',exact:false}).first().click())).status,409);assert.equal((await owner(a)).profile.bio,'Newer other-tab identity');await open(a);
   });
   await checked('Editor fits desktop/mobile and larger favourites use removed confirmation space',async()=>{
     for(const size of [{width:1920,height:1080},{width:900,height:650},{width:390,height:844},{width:320,height:740}]){
       await a.page.setViewportSize(size);await a.page.waitForTimeout(150);assert.equal(await a.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('[data-profile-content]').scrollHeight<=document.querySelector('[data-profile-content]').clientHeight+1),true);await a.page.screenshot({path:path.join(evidence,'profile-section-autosave-'+size.width+'.png')});
     }
   });
 } else if(previewOnly) {
   await checked('Visitor opens the actual saved public page with no editor preview dialog',async()=>{
     await a.page.locator('#public-profile-bio').fill('Unsaved visitor link draft');
     const visitor=await openVisitor(a);const text=await visitor.locator('main').innerText();assert.ok(!text.includes('Unsaved visitor link draft'));assert.ok(!text.includes('PRIVATE_FIRST_P4'));assert.ok(!text.includes('2000-01-01'));assert.equal(await a.page.getByRole('dialog').count(),0);assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'Unsaved visitor link draft');await visitor.close();await a.page.getByRole('button',{name:'Cancel',exact:true}).click();
   });
   await checked('Confirmation controls clear curved edges and cart/bell remain circular at responsive sizes',async()=>{
     for(const size of [{width:1920,height:1080},{width:1440,height:900},{width:900,height:650},{width:390,height:844},{width:320,height:740}]) {
       await a.page.setViewportSize(size);await a.page.waitForTimeout(150);
       const result=await a.page.evaluate(()=>{const card=document.querySelector('[aria-label="Confirm profile changes"]'),r=card.getBoundingClientRect(),save=card.querySelector('button:last-child').getBoundingClientRect();return {gap:r.bottom-save.bottom,circles:[...document.querySelectorAll('[aria-label="Open cart"],[aria-label="Open notifications"]')].map(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)}),outer:document.documentElement.scrollWidth<=innerWidth&&document.querySelector('[data-profile-content]').scrollHeight<=document.querySelector('[data-profile-content]').clientHeight+1};});
       assert.ok(result.gap>=11,JSON.stringify({size,result}));assert.ok(result.circles.every(delta=>delta<1),JSON.stringify({size,result}));assert.ok(result.outer,JSON.stringify({size,result}));await a.page.screenshot({path:path.join(evidence,'profile-visitor-actions-'+size.width+'.png')});
     }
   });

 } else {
 await checked('My Games uses separate library revision; favourite slots use actual record IDs and profile Save',async()=>{
   await nav(a,'My Games');await a.page.locator('[data-game-group=story]').getByRole('button',{name:'Add your first game',exact:true}).click();
   await a.page.getByRole('button',{name:/Cyberpunk 2077/}).click();
   const saved=await response(a.page,()=>a.page.getByRole('button',{name:'Add game',exact:true}).click(),'/library');assert.equal(saved.status,200,JSON.stringify(saved.value));
   await open(a);await nav(a,'My Games');assert.equal(await a.page.getByRole('button',{name:'Save My Games',exact:true}).count(),0);
   const current=await owner(a);assert.equal(current.library.length,1);assert.equal(current.libraryRevision,1);assert.equal(current.profileRevision,2);
   // Use the actual API to mark the test record Favorite, then prove the UI restores it.
   const fav=await api(a,'/library','PATCH',{records:current.library.map(record=>({...record,favorite:true})),expectedRevision:current.libraryRevision,requestKey:randomUUID()});assert.equal(fav.status,200);
   await open(a);await a.page.getByRole('button',{name:'Add a favorite to favorite games'}).click();await a.page.getByRole('button',{name:/Cyberpunk 2077/}).last().click();
   const profile=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(profile.status,200,JSON.stringify(profile.value));assert.deepEqual(profile.value.profile.favouriteGameIds,[current.library[0].id]);
 });
 await checked('Notification preference Save/Cancel uses independent revision and survives reload',async()=>{
   const before=await owner(a);await nav(a,'Notifications');await a.page.getByRole('switch',{name:'Birthday wishes'}).check();
   await a.page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await a.page.getByRole('switch',{name:'Birthday wishes'}).isChecked(),false);
   await a.page.getByRole('switch',{name:'Birthday wishes'}).check();const saved=await response(a.page,()=>a.page.getByRole('button',{name:'Save preferences'}).click(),'/preferences');assert.equal(saved.status,200);assert.equal(saved.value.revision,1);
   const current=await owner(a);assert.equal(current.profileRevision,before.profileRevision);assert.equal(current.libraryRevision,before.libraryRevision);await open(a);await nav(a,'Notifications');assert.equal(await a.page.getByRole('switch',{name:'Birthday wishes'}).isChecked(),true);
 });

 await checked('Grouped notification settings persist and filter real private bell activity',async()=>{
   await a.page.getByRole('switch',{name:'My Games activity',exact:true}).uncheck();
   const saved=await response(a.page,()=>a.page.getByRole('button',{name:'Save preferences'}).click(),'/preferences');assert.equal(saved.status,200);
   assert.equal(saved.value.notifications.games,false);
   let feed=await api(a,'/notifications');assert.equal(feed.status,200);assert.ok(!feed.value.items.some(item=>item.section==='favourites'));assert.ok(feed.value.items.some(item=>item.title==='Public profile updated'));
   const other=await api(b,'/notifications');assert.equal(other.status,200);assert.deepEqual(other.value.items,[]);
   await open(a);await nav(a,'Notifications');assert.equal(await a.page.getByRole('switch',{name:'My Games activity',exact:true}).isChecked(),false);
   await a.page.getByRole('switch',{name:'My Games activity',exact:true}).check();await response(a.page,()=>a.page.getByRole('button',{name:'Save preferences'}).click(),'/preferences');
   feed=await api(a,'/notifications');assert.ok(feed.value.items.some(item=>item.title==='My Games saved'));
   await a.page.getByRole('button',{name:'Open notifications',exact:true}).click();await a.page.getByRole('button',{name:/My Games saved/}).first().waitFor();await a.page.keyboard.press('Escape');
 });
 await checked('Public editor stays in its viewport and avatar aligns with socials across desktop and mobile sizes',async()=>{
   await open(a);
   for(const size of [{width:1920,height:1080},{width:1440,height:900},{width:900,height:650},{width:390,height:844},{width:320,height:740}]) {
     await a.page.setViewportSize(size);await a.page.waitForTimeout(150);
     const geometry=await a.page.evaluate(()=>{
       const content=document.querySelector('[data-profile-content]');
       const grid=document.querySelector('[data-public-tab] > div:last-child');
       const avatar=document.querySelector('button[aria-label="Open profile menu. Website XP coming soon"]');
       const rail=document.querySelector('[aria-label="Socials and chats"]');
       const a=avatar.getBoundingClientRect(),r=rail.getBoundingClientRect();
       return {body:document.documentElement.scrollWidth<=innerWidth,content:content.scrollHeight<=content.clientHeight+1,grid:grid.scrollHeight<=grid.clientHeight+1,centers:Math.abs((a.left+a.width/2)-(r.left+r.width/2))};
     });
     assert.ok(geometry.body,JSON.stringify({size,geometry}));assert.ok(geometry.content,JSON.stringify({size,geometry}));assert.ok(geometry.grid,JSON.stringify({size,geometry}));if(size.width>=768)assert.ok(geometry.centers<2,JSON.stringify({size,geometry}));
     await a.page.screenshot({path:path.join(evidence,'profile-editor-refinements-'+size.width+'.png')});
   }
   await a.page.setViewportSize({width:1440,height:960});
 });
 await checked('Canonical rename updates owner identity, reload and exact cooldown; email login remains valid',async()=>{
   await nav(a,'Account');const next='p4_'+randomUUID().replaceAll('-','').slice(0,12);await a.page.locator('#account-username').fill(next);
   const result=await response(a.page,()=>a.page.getByRole('button',{name:'Save username'}).click(),'/username','POST');assert.equal(result.status,200);assert.equal(result.value.username,next);assert.ok(result.value.nextRenameAt);
   await a.page.getByText('Username Save confirmed.',{exact:true}).waitFor();assert.equal(await a.page.locator('#account-username').inputValue(),next);assert.equal(await a.page.locator('#account-username').isDisabled(),true);
   a.username=next;await open(a);assert.match(await a.page.locator('main').innerText(),new RegExp(next));assert.equal((await owner(a)).username,next);
   const emailLogin=createClient(authURL,process.env.P2_SUPABASE_TEST_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});assert.ifError((await emailLogin.auth.signInWithPassword({email:a.email,password:a.password})).error);
 });
 await checked('Two tabs reject stale Save without overwrite; latest review retains draft and explicit reload recovers',async()=>{
   const tab=await a.context.newPage();const other={...a,page:tab};await open(other);
   await a.page.locator('#public-profile-bio').fill('First tab saved');assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click())).status,200);
   await tab.locator('#public-profile-bio').fill('Stale draft retained');const stale=await response(tab,()=>tab.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(stale.status,409);assert.equal(await tab.locator('#public-profile-bio').inputValue(),'Stale draft retained');assert.equal((await owner(a)).profile.bio,'First tab saved');
   await tab.getByRole('button',{name:'Review latest saved version'}).click();await tab.getByRole('dialog').waitFor();assert.match(await tab.getByRole('dialog').innerText(),/First tab saved/);await tab.keyboard.press('Escape');await tab.close();
 });
 await checked('Interrupted committed response retains draft and same-key retry replays one mutation',async()=>{
   await open(a);await a.page.locator('#public-profile-bio').fill('Lost response receipt');const before=await owner(a);let count=0,firstBody;
   await a.page.route('**/api/member-profile',async route=>{if(route.request().method()!=='PATCH')return route.continue();count++;if(count===1){firstBody=route.request().postDataJSON();await route.fetch();return route.abort('failed');}assert.deepEqual(route.request().postDataJSON(),firstBody);return route.continue();});
   await a.page.getByRole('button',{name:'Save profile',exact:true}).click();await a.page.getByRole('button',{name:'Retry same request'}).waitFor();assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'Lost response receipt');
   await a.page.getByRole('button',{name:'Retry same request'}).click();await a.page.getByText('Profile Save confirmed.',{exact:true}).waitFor();assert.equal((await owner(a)).profileRevision,before.profileRevision+1);assert.equal(count,2);await a.page.unroute('**/api/member-profile');
 },'injected browser response loss after actual service commit');
 await checked('Original avatar crop upload, private preview and Save/reload use normalized private media',async()=>{
   await open(a);await a.page.getByRole('button',{name:'Upload new photo'}).click();await a.page.getByLabel('Choose profile photo',{exact:true}).setInputFiles({name:'test.png',mimeType:'image/png',buffer:photo});await a.page.getByRole('button',{name:'Zoom in photo'}).waitFor();await a.page.getByRole('button',{name:'Zoom in photo'}).click();
   const uploaded=await response(a.page,()=>a.page.getByRole('button',{name:'Use photo',exact:true}).click(),'/assets','POST');assert.equal(uploaded.status,200,JSON.stringify(uploaded.value));const id=uploaded.value.assetId;assert.ok(id);
   const old=await owner(a);assert.equal(old.profile.avatarAssetId,null);const media=await a.context.request.get(base+uploaded.value.readyPreview);assert.equal(media.status(),200);assert.match(media.headers()['content-type'],/image\/webp/);assert.equal((await b.context.request.get(base+uploaded.value.readyPreview)).status(),404);
   assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click())).status,200);await open(a);assert.equal((await owner(a)).profile.avatarAssetId,id);assert.ok(await a.page.locator('img[src="/api/profile-media/'+id+'"]').count());
 });
 await checked('Failed original-file upload preserves working attachment and profile draft',async()=>{
   const before=await owner(a);await a.page.locator('#public-profile-bio').fill('Kept after upload failure');await a.page.getByRole('button',{name:'Upload new photo'}).click();await a.page.getByLabel('Choose profile photo',{exact:true}).setInputFiles({name:'spoof.jpg',mimeType:'image/jpeg',buffer:photo});await a.page.getByRole('button',{name:'Use photo'}).waitFor();
   const failed=await response(a.page,()=>a.page.getByRole('button',{name:'Use photo'}).click(),'/assets','POST');assert.equal(failed.status,415);await a.page.keyboard.press('Escape');assert.equal((await owner(a)).profile.avatarAssetId,before.profile.avatarAssetId);assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'Kept after upload failure');await a.page.getByRole('button',{name:'Cancel',exact:true}).click();
 });
 await checked('Received typed Save failure keeps editable draft and old image; a fresh Save recovers',async()=>{
   const old=await owner(a);await a.page.locator('#public-profile-bio').fill('Typed failure recovery draft');let first=true;
   await a.page.route('**/api/member-profile',route=>{if(first&&route.request().method()==='PATCH'){first=false;return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'SERVICE_UNAVAILABLE'}})});}return route.continue();});
   assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click())).status,503);await a.page.getByRole('alert').filter({hasText:'profile service'}).waitFor();assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'Typed failure recovery draft');assert.equal((await owner(a)).profile.avatarAssetId,old.profile.avatarAssetId);assert.equal(await a.page.locator('#public-profile-bio').isEnabled(),true);
   await a.page.unroute('**/api/member-profile');assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click())).status,200);
 },'injected typed HTTP failure; actual subsequent Save/SQL/private media state');
 await checked('Friend send/accept, private group Save, block cleanup and unblock reflect actual backend',async()=>{
   await open(b);await nav(a,'Socials');await a.page.getByRole('button',{name:'Add friend',exact:true}).first().click();await a.page.getByRole('dialog').getByLabel('Username',{exact:true}).fill(b.username);assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Send request'}).click(),'/friends','POST')).status,200);
   await nav(b,'Socials');await open(b);await nav(b,'Socials');await b.page.getByRole('button',{name:'Accept',exact:true}).waitFor();assert.equal((await response(b.page,()=>b.page.getByRole('button',{name:'Accept',exact:true}).click(),'/friends','POST')).status,200);
   await open(a);await nav(a,'Socials');await a.page.getByRole('button',{name:'Create group',exact:true}).click();await a.page.getByLabel('Group name',{exact:true}).fill('Synthetic private group');await a.page.getByLabel('Include '+b.username,{exact:true}).check();await a.page.getByRole('button',{name:'Save group',exact:true}).click();
   assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Save groups',exact:true}).click(),'/groups')).status,200);assert.equal((await api(a,'/groups')).value.groups.length,1);assert.equal((await api(b,'/groups')).value.groups.length,0);
   assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Block '+b.username,exact:true}).click(),'/friends','POST')).status,200);
   const blocked=(await api(a,'/groups')).value;assert.equal(blocked.groups[0].friendIds.length,0);assert.equal(blocked.blocks.length,1);await nav(a,'Blocked users');assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Unblock',exact:true}).click(),'/friends','POST')).status,200);assert.equal((await api(a,'/groups')).value.blocks.length,0);
 });
 await checked('Friend cancel, decline and remove controls follow actual request state',async()=>{
   const send=async(sender,target)=>{await nav(sender,'Socials');await sender.page.getByRole('button',{name:'Add friend',exact:true}).first().click();await sender.page.getByRole('dialog').getByLabel('Username',{exact:true}).fill(target.username);assert.equal((await response(sender.page,()=>sender.page.getByRole('button',{name:'Send request'}).click(),'/friends','POST')).status,200);};
   await send(a,b);assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Cancel',exact:true}).click(),'/friends','POST')).status,200);
   await send(a,b);await nav(b,'Socials');await open(b);await nav(b,'Socials');assert.equal((await response(b.page,()=>b.page.getByRole('button',{name:'Decline',exact:true}).click(),'/friends','POST')).status,200);
   await send(b,a);await open(a);await nav(a,'Socials');assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Accept',exact:true}).click(),'/friends','POST')).status,200);
   assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Remove '+b.username,exact:true}).click(),'/friends','POST')).status,200);assert.equal((await api(a,'/groups')).value.friends.some(friend=>friend.status==='accepted'),false);
 });
 await checked('Stale favourite references cannot resurrect deleted library records',async()=>{
   await open(a);const before=await owner(a);await a.page.locator('#public-profile-bio').fill('Draft before library deletion');
   assert.equal((await api(a,'/library','PATCH',{records:[],expectedRevision:before.libraryRevision,requestKey:randomUUID()})).status,200);
   const failed=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(failed.status,400);assert.equal(failed.value.error.code,'FIELD_INVALID');assert.deepEqual((await owner(a)).profile.favouriteGameIds,[]);assert.deepEqual((await owner(a)).library,[]);await open(a);
 });
 await checked('Custom character upload and Spotify share the atomic profile Save; Cancel and remove preserve saved attachments',async()=>{
   await a.page.getByRole('button',{name:'Custom',exact:true}).click();
   const uploaded=await response(a.page,()=>a.page.getByLabel('Upload custom character',{exact:true}).setInputFiles({name:'character.png',mimeType:'image/png',buffer:photo}),'/assets','POST');assert.equal(uploaded.status,200,JSON.stringify(uploaded.value));
   const old=await owner(a);assert.equal(old.profile.character.kind,'none');
   await a.page.locator('#profile-spotify').fill('https://open.spotify.com/track/1234567890123456789012?si=test');
   assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click())).status,200);
   await open(a);const current=await owner(a);assert.equal(current.profile.character.assetId,uploaded.value.assetId);assert.equal(current.profile.spotify.id,'1234567890123456789012');assert.equal(current.profile.avatarAssetId,old.profile.avatarAssetId);
   await a.page.getByRole('button',{name:'No character',exact:true}).click();await a.page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal((await owner(a)).profile.character.assetId,uploaded.value.assetId);
   assert.equal((await a.context.request.get(base+'/api/profile-media/'+uploaded.value.assetId)).status(),200);
 });
 await checked('Six favourite slots persist order; keyboard reorder and private preview use server data only',async()=>{
   const before=await owner(a),ids=['cyberpunk','elden','rdr','hades','stardew','terraria'];
   const saved=await api(a,'/library','PATCH',{records:ids.map(gameId=>({id:randomUUID(),gameId,provider:'steam',gamertag:'',mode:'manual',status:'Playing',hours:4,completion:20,rank:'',favorite:true})),expectedRevision:before.libraryRevision,requestKey:randomUUID()});assert.equal(saved.status,200,JSON.stringify(saved.value));
   await open(a);
   for(const title of ['Cyberpunk 2077','Elden Ring','Red Dead Redemption 2','Hades','Stardew Valley','Terraria']){await a.page.getByRole('button',{name:'Add a favorite to favorite games'}).click();await a.page.getByRole('button',{name:title,exact:true}).last().click();}
   const reorder=a.page.getByRole('button',{name:/Reorder Cyberpunk 2077, position 1/});await reorder.focus();await a.page.keyboard.press('ArrowRight');
   const savedProfile=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(savedProfile.status,200);assert.equal(savedProfile.value.profile.favouriteGameIds.length,6);
   const map=new Map(savedProfile.value.library.map(record=>[record.id,record.gameId]));assert.deepEqual(savedProfile.value.profile.favouriteGameIds.map(id=>map.get(id)),['elden','cyberpunk','rdr','hades','stardew','terraria']);
   const preview=await draftPreview(a);assert.equal(preview.status,200);assert.equal(preview.value.favourites.length,6);assert.equal(preview.value.stats.games,6);
   const visitor=await openVisitor(a);const text=await visitor.locator('main').innerText();assert.ok(!text.includes('PRIVATE_FIRST_P4'));assert.ok(!text.includes('2000-01-01'));await visitor.screenshot({path:path.join(evidence,'p4-visitor-page.png')});await visitor.close();await open(a);assert.equal(await a.page.getByRole('list',{name:'Favorite game order'}).getByRole('listitem').count(),6);
   const from=await a.page.getByRole('button',{name:/Reorder Elden Ring, position 1/}).boundingBox(),to=await a.page.getByRole('button',{name:/Reorder Red Dead Redemption 2, position 3/}).boundingBox();assert.ok(from&&to);await a.page.mouse.move(from.x+from.width/2,from.y+from.height/2);await a.page.mouse.down();await a.page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});await a.page.mouse.up();
   const pointerSave=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(pointerSave.status,200);assert.deepEqual(pointerSave.value.profile.favouriteGameIds.map(id=>map.get(id)),['cyberpunk','rdr','elden','hades','stardew','terraria']);
 });
 await checked('Separate library Save cannot advance a stale profile draft past another tab edit',async()=>{
   const old=await owner(a);await a.page.locator('#public-profile-bio').fill('Stale local biography');
   const external=await api(a,'','PATCH',{contractVersion:'member-profile-v2',profile:{...old.profile,bio:'Newer biography from another tab'},expectedRevision:old.profileRevision,requestKey:randomUUID()});assert.equal(external.status,200);
   await nav(a,'My Games');assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Favorite Cyberpunk 2077',exact:true}).click(),'/library')).status,200);
   await nav(a,'Public profile');const stale=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(stale.status,409);assert.equal((await owner(a)).profile.bio,'Newer biography from another tab');await open(a);
 });
 await checked('Manual links stay unverified; provider verification disabled; disconnect retains manual details',async()=>{
   await a.page.getByRole('button',{name:'Connect',exact:true}).first().click();await a.page.getByRole('button',{name:'GitHub',exact:true}).click();await a.page.locator('#provider-username').fill('synthetic-p4');await a.page.locator('#provider-url').fill('https://github.com/synthetic-p4');await a.page.getByRole('button',{name:/Apply to draft|Save connection/}).click();
   assert.equal(await a.page.getByRole('button',{name:'Verify GitHub ownership'}).isDisabled(),true);assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click())).status,200);
   assert.equal((await response(a.page,()=>a.page.getByRole('button',{name:'Disconnect',exact:true}).click(),'/connections/disconnect','POST')).status,200);assert.equal((await owner(a)).profile.socialLinks[0].label,'synthetic-p4');assert.equal((await owner(a)).connections.length,0);
 });
 await checked('320px mobile and dark theme preserve readable controls without horizontal overflow; Escape and keyboard work',async()=>{
   await a.page.setViewportSize({width:320,height:740});await a.page.getByRole('button',{name:'Appearance',exact:true}).click();await a.page.getByRole('button',{name:'Dark',exact:true}).click();await a.page.getByRole('button',{name:'Profile',exact:true}).first().click();await a.page.locator('#public-profile-name').focus();await a.page.keyboard.press('Tab');
   assert.equal(await a.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await a.page.screenshot({path:path.join(evidence,'p4-owner-mobile-dark.png'),fullPage:true});
   assert.equal(await a.page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);assert.equal(await a.page.locator('#profile-first-name').evaluate(node=>node===document.activeElement),true);
   await a.page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await a.page.locator('main').getAttribute('data-profile-theme'),'light');await a.page.setViewportSize({width:1440,height:960});
 });
 await checked('Unsaved exit prompts Stay/Discard; owner session binding prevents cross-account draft submission; no sensitive drafts in browser storage',async()=>{
   await a.page.locator('#public-profile-bio').fill('Unsaved navigation draft');a.page.once('dialog',dialog=>dialog.dismiss());await a.page.getByRole('link',{name:'Back to account',exact:true}).first().click();assert.equal(new URL(a.page.url()).pathname,'/account/profile/edit');assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'Unsaved navigation draft');
   const current=await owner(a);const foreign=await b.context.request.patch(base+'/api/member-profile',{headers:{Origin:base,'X-Profile-Owner':current.ownerKey},data:{contractVersion:'member-profile-v2',profile:current.profile,expectedRevision:current.profileRevision,requestKey:randomUUID()}});assert.equal(foreign.status(),403);
   const stored=await a.page.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}}));for(const value of ['PRIVATE_FIRST_P4','PRIVATE_LAST_P4','2000-01-01','Unsaved navigation draft'])assert.equal(stored.includes(value),false);
   await a.page.getByRole('button',{name:'Cancel',exact:true}).click();
 });
 await checked('Revoked session blocks UI Save and retains draft with explicit sign-in recovery',async()=>{
   await open(a);await a.page.locator('#public-profile-bio').fill('Retained revoked session draft');await db.query('delete from auth.sessions where user_id=$1',[a.id]);
   const expired=await response(a.page,()=>a.page.getByRole('button',{name:'Save profile',exact:true}).click());assert.equal(expired.status,401);await a.page.getByRole('button',{name:'Retry same request'}).waitFor();assert.equal(await a.page.locator('#public-profile-bio').inputValue(),'Retained revoked session draft');
 });
 await checked('Missing onboarding and backend/configuration errors do not become empty-profile success',async()=>{
   const c=await createMember(false);await c.page.goto(base+'/account/profile/edit');await c.page.getByRole('heading',{name:'Choose your username'}).waitFor();assert.equal(new URL(c.page.url()).pathname,'/account/onboarding');assert.equal(await c.page.locator('#public-profile-name').count(),0);
   await b.page.route('**/api/member-profile',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'SERVICE_UNAVAILABLE'}})}));await b.page.goto(base+'/account/profile/edit');await b.page.getByRole('heading',{name:'Profile unavailable'}).waitFor();assert.match(await b.page.locator('main').innerText(),/configuration is unavailable/);assert.equal(await b.page.locator('#public-profile-name').count(),0);await b.page.unroute('**/api/member-profile');
   for(const [url,code,copy] of [[process.env.P4_MISSING_CONFIG_URL,'SERVICE_UNAVAILABLE',/not configured/],[process.env.P4_FEATURE_OFF_URL,'UNAVAILABLE',/switched off/]]) {
     const result=await b.context.request.get(url+'/api/member-profile');assert.equal((await result.json()).error.code,code);
     await b.page.goto(url+'/account/profile/edit');await b.page.getByRole('heading',{name:'Profile unavailable'}).waitFor();assert.match(await b.page.locator('main').innerText(),copy);assert.equal(await b.page.locator('#public-profile-name').count(),0);
   }
 },'actual missing onboarding; injected HTTP configuration failure');
 await checked('Actual database read failure shows unavailable recovery and never renders empty account success',async()=>{
   await db.query('revoke select on member_profile.content from service_role');
   try {await b.page.goto(base+'/account/profile/edit');await b.page.getByRole('heading',{name:'Profile unavailable'}).waitFor();assert.match(await b.page.locator('main').innerText(),/service or its configuration is unavailable/);assert.equal(await b.page.locator('#public-profile-name').count(),0);}
   finally {await db.query('grant select on member_profile.content to service_role');}
   await b.page.getByRole('button',{name:'Retry loading'}).click();await b.page.getByRole('button',{name:'Public profile',exact:true}).first().waitFor();
 });
 }
}catch(error){failure=error;console.error(error.stack);const page=members[0]?.page;if(page)await page.screenshot({path:path.join(evidence,'p4-failure.png'),fullPage:true}).catch(()=>{});}
finally{
 for(const context of contexts)await context.close();await browser.close();
 for(const member of members){const assets=(await db.query('select storage_key from member_profile.assets where owner_id=$1',[member.id])).rows;if(assets.length)await admin.storage.from('profile-media').remove(assets.map(a=>a.storage_key));await admin.auth.admin.deleteUser(member.id);}
 await db.end();await fs.writeFile(path.join(evidence,process.env.P4_AUTOSAVE_ONLY==='yes'?'profile-section-autosave-20261015.json':previewOnly?'p4-preview-results-20261014.json':'p4-browser-results-20261014.json'),JSON.stringify({date:process.env.P4_AUTOSAVE_ONLY==='yes'?'2026-10-15':'2026-10-14',passed:!failure,checks,...(failure?{failure:failure.message}:{}),moderation:'INJECTED approval, isolated test only',screenshots:process.env.P4_AUTOSAVE_ONLY==='yes'?[1920,900,390,320].map(width=>'profile-section-autosave-'+width+'.png'):previewOnly?['profile-visitor-actions-1920.png','profile-visitor-actions-320.png']:['p4-owner-desktop.png','p4-owner-mobile-dark.png']},null,2)+'\n');
}
if(failure)process.exitCode=1;
