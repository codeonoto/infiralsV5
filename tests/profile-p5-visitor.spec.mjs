// Disposable actual browser/Auth/Next/SQL/Storage proof. Injections are labelled per group.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import pg from 'pg';
import sharp from 'sharp';
import {profileReturnPath} from '../src/lib/accounts/return-path.ts';

const base=process.env.P3_API_TEST_URL, authURL=process.env.P2_SUPABASE_TEST_URL;
assert.equal(process.env.P2_DISPOSABLE_TEST_WRITES,'yes');
for(const value of [base,authURL,process.env.P2_SUPABASE_TEST_DB_URL])assert.equal(new URL(value).hostname,'127.0.0.1');
const {chromium}=await import(pathToFileURL(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({channel:'msedge',headless:true});
const admin=createClient(authURL,process.env.P2_SUPABASE_TEST_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const db=new pg.Client({connectionString:process.env.P2_SUPABASE_TEST_DB_URL});await db.connect();
const evidence=path.resolve(process.env.PROFILE_TEST_EVIDENCE_DIR||'docs/accounts/profile/evidence'), members=[],contexts=[],checks=[],visual=[];let failure;
const checked=async(name,fn,scope='actual browser/Next/Auth/Postgres/private Storage')=>{await fn();checks.push({name,result:'PASS',scope});console.log('PASS',name);};
async function createMember(){
 const username='p5_'+randomUUID().replaceAll('-','').slice(0,12),email=username+'@example.invalid',password=randomUUID()+'Ab1!';
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(created.error);
 const member={id:created.data.user.id,username,email,password};members.push(member);let cookies=[];
 const client=createServerClient(authURL,process.env.P2_SUPABASE_TEST_ANON_KEY,{cookies:{getAll:()=>cookies,setAll:values=>{for(const value of values){cookies=cookies.filter(c=>c.name!==value.name);cookies.push(value);}}}});
 assert.ifError((await client.auth.signInWithPassword({email,password})).error);member.client=client;
 assert.ifError((await client.rpc('complete_account_profile',{p_username:username,p_marketing_opt_in:false,p_terms_accepted:true})).error);
 const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});contexts.push(context);
 await context.addCookies(cookies.filter(c=>c.value).map(({name,value})=>({name,value,url:base,sameSite:'Lax'})));
 member.context=context;member.page=await context.newPage();return member;
}
async function api(context,part='',method='GET',body){const r=await context.request.fetch(base+'/api/member-profile'+part,{method,headers:{Origin:base},...(body?{data:body}:{})});return{status:r.status(),value:await r.json()};}
async function owner(m){const result=await api(m.context);assert.equal(result.status,200);return result.value;}
async function save(m,patch){const old=await owner(m);const result=await api(m.context,'','PATCH',{contractVersion:'member-profile-v2',profile:{...old.profile,...patch},expectedRevision:old.profileRevision,requestKey:randomUUID()});assert.equal(result.status,200,JSON.stringify(result.value));return result.value;}
async function visit(page,name){const response=await page.goto(base+'/u/'+name);await page.getByRole('button',{name:'Share profile',exact:true}).waitFor();const cookie=page.getByRole('button',{name:'Dismiss cookie notice',exact:true});if(await cookie.isVisible())await cookie.click();return response;}
async function click(page,label){const done=page.waitForResponse(r=>r.url().endsWith('/friend')&&r.request().method()==='POST');await page.getByRole('button',{name:label,exact:true}).click();const response=await done;assert.equal(response.status(),200,await response.text());return response.json();}
async function capture(page,width,height,file) {
 const total=await page.evaluate(()=>document.documentElement.scrollHeight);
 if(total<=height){await page.screenshot({path:path.join(evidence,file)});return 'settled viewport';}
 // Warm real lazy images, then stitch settled actual viewport captures.
 for(let y=0;y<total;y+=height){await page.evaluate(y=>window.scrollTo(0,y),y);await page.waitForTimeout(300);}
 const slices=[];let covered=0;
 while(covered<total){
   await page.evaluate(y=>window.scrollTo(0,y),Math.min(covered,total-height));await page.waitForTimeout(2000);
   const top=await page.evaluate(()=>scrollY),cropTop=covered-top,segmentHeight=Math.min(height-cropTop,total-covered);
   const screenshot=await page.screenshot();const input=await sharp(screenshot).extract({left:0,top:cropTop,width,height:segmentHeight}).png().toBuffer();slices.push({input,left:0,top:covered});covered+=segmentHeight;
 }
 await sharp({create:{width,height:total,channels:4,background:'#ffffff'}}).composite(slices).png().toFile(path.join(evidence,file));await page.evaluate(()=>window.scrollTo(0,0));return `stitched ${slices.length} settled viewports after real scroll warm-up`;
}
const privateMarkers=['P5_PRIVATE_FIRST','P5_PRIVATE_LAST','2000-01-01'];
function publicOnly(text,a,b){for(const token of [...privateMarkers,a.email,a.id,b.email,b.id,'ownerKey','birthdayWishes','firstName','lastName','favouriteGameIds','friendIds','storage_key','requestKey'])assert.ok(!text.includes(token),'Public leak: '+token);}
try{
 const a=await createMember(),b=await createMember();
 const guest=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});contexts.push(guest);const page=await guest.newPage();
 await checked('Unknown and uninitialized visitor routes are unavailable 404; footer omitted',async()=>{
   for(const name of ['unknown_p5_member',a.username]){const res=await page.goto(base+'/u/'+name);assert.equal(res.status(),404);await page.getByRole('heading',{name:'Profile unavailable',exact:true}).waitFor();assert.equal(await page.locator('footer').count(),0);assert.equal(await page.locator('.site-header').count(),1);}
 });
 await checked('First required owner Save enables actual visitor; unsaved draft stays private; update/reload reflects Save',async()=>{
   await a.page.goto(base+'/account/profile/edit');await a.page.getByRole('button',{name:'Public profile',exact:true}).first().click();
   await a.page.locator('#public-profile-name').fill('Synthetic P5 member');await a.page.locator('#profile-first-name').fill(privateMarkers[0]);await a.page.locator('#profile-last-name').fill(privateMarkers[1]);
   await a.page.locator('#public-profile-dob').click();await a.page.getByRole('button',{name:/Saturday, January 1st, 2000/}).click();
   const done=a.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/member-profile'&&r.request().method()==='PATCH');await a.page.getByRole('button',{name:'Save profile',exact:true}).click();assert.equal((await done).status(),200);
   await visit(page,a.username);assert.ok((await page.locator('main').innerText()).includes('Synthetic P5 member'));assert.ok((await page.locator('main').innerText()).includes('No favourite games selected.'));assert.ok((await page.locator('main').innerText()).includes('No music selected.'));await page.screenshot({path:path.join(evidence,'p5-empty-desktop.png')});
   await a.page.locator('#public-profile-bio').fill('UNSAVED_P5_DRAFT');await page.reload();assert.ok(!(await page.content()).includes('UNSAVED_P5_DRAFT'));
   const done2=a.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/member-profile'&&r.request().method()==='PATCH');await a.page.getByRole('button',{name:'Save profile',exact:true}).click();assert.equal((await done2).status(),200);await page.reload();assert.ok((await page.locator('main').innerText()).includes('UNSAVED_P5_DRAFT'));
   await save(b,{displayName:'Synthetic P5 member B',dob:'2001-02-03'});
 });
 await checked('Guest/B identical public allowlist; private data absent from raw HTML, RSC, API, rendered props and metadata',async()=>{
   const anon=await api(guest,'/public/'+a.username),member=await api(b.context,'/public/'+a.username);assert.equal(anon.status,200);assert.deepEqual(anon.value,member.value);
   for(const context of [guest,b.context]){
     const html=await context.request.get(base+'/u/'+a.username);assert.match(html.headers()['cache-control'],/no-store/);publicOnly(await html.text(),a,b);
     const rsc=await context.request.get(base+'/u/'+a.username,{headers:{RSC:'1'}});publicOnly(await rsc.text(),a,b);
     publicOnly(JSON.stringify((await api(context,'/public/'+a.username)).value),a,b);
   }
   await visit(b.page,a.username);publicOnly(await b.page.content(),a,b);assert.match(await b.page.locator('meta[name="robots"]').getAttribute('content'),/noindex/);
   assert.equal(await page.locator('[aria-label="Open visitor controls"]').count(),0);assert.equal(await page.getByRole('button',{name:'Back to owner'}).count(),0);assert.equal(await page.locator('footer').count(),0);assert.equal(await page.locator('.site-header').count(),1);
   const state=(await api(b.context,'/public/'+a.username+'/relationship')).value;assert.deepEqual(state,{state:'none'});publicOnly(JSON.stringify(state),a,b);
 });
 await checked('Guest sign-in return uses actual Auth cookies and returns without auto request; malicious returns rejected',async()=>{
   await page.getByRole('button',{name:'Add friend',exact:true}).click();await page.waitForURL('**/auth?returnTo=*');assert.equal(new URL(page.url()).searchParams.get('returnTo'),'/u/'+a.username);
   // Test-only CAPTCHA widget injection; actual password form/email handler/Auth/session remain real.
   await guest.route('https://challenges.cloudflare.com/**',route=>route.fulfill({contentType:'application/javascript',body:'window.turnstile={render:(el,opts)=>{setTimeout(()=>opts.callback("p5-isolated-captcha"),20);return "test"},remove:()=>{}}'}));
   await page.reload();await page.locator('#account-email').fill(b.email);await page.locator('#account-password').fill(b.password);
   const login=page.waitForResponse(r=>r.url().endsWith('/auth/email'));await page.getByRole('button',{name:'Sign in',exact:true}).click();assert.equal((await login).status(),200);await page.waitForURL(base+'/u/'+a.username);await page.getByRole('button',{name:'Add friend',exact:true}).waitFor();
   assert.equal((await db.query('select count(*)::int n from member_profile.relationships where low_id=least($1::uuid,$2::uuid) and high_id=greatest($1::uuid,$2::uuid)',[a.id,b.id])).rows[0].n,0);
   for(const bad of ['https://evil.invalid/u/name','//evil.invalid','/u/name?send=1','/u/name#x','/u/%2f%2fevil','/account/profile/edit','\\evil.invalid','/u/name/../other'])assert.equal(profileReturnPath(bad),'/account');
   assert.equal(profileReturnPath('/u/'+a.username),'/u/'+a.username);
   await page.goto(base+'/auth?returnTo='+encodeURIComponent('https://evil.invalid'));await page.locator('#account-email').fill(b.email);await page.locator('#account-password').fill(b.password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL(base+'/account');
   await guest.clearCookies();await visit(page,a.username);
 },'actual browser/password/Auth/cookie/return; INJECTED CAPTCHA widget only; no provider certification');
 await checked('Visitor send/cancel/accept/decline, self and accepted states reflect database; no private contact lists',async()=>{
   await visit(b.page,a.username);assert.deepEqual(await click(b.page,'Add friend'),{state:'outgoing'});assert.equal(await b.page.getByRole('button',{name:'Add friend',exact:true}).count(),0);
   assert.deepEqual(await click(b.page,'Cancel request'),{state:'none'});await click(b.page,'Add friend');await visit(a.page,b.username);assert.deepEqual(await click(a.page,'Decline'),{state:'none'});
   await visit(b.page,a.username);await click(b.page,'Add friend');await visit(a.page,b.username);assert.deepEqual(await click(a.page,'Accept'),{state:'friends'});await b.page.reload();assert.equal(await b.page.getByRole('button',{name:'Add friend',exact:true}).count(),0);
   await visit(a.page,a.username);assert.equal(await a.page.getByRole('button',{name:'Add friend',exact:true}).count(),0);assert.deepEqual((await api(a.context,'/public/'+a.username+'/relationship')).value,{state:'self'});
   const row=(await db.query('select status from member_profile.relationships where low_id=least($1::uuid,$2::uuid) and high_id=greatest($1::uuid,$2::uuid)',[a.id,b.id])).rows[0];assert.equal(row.status,'accepted');
 });
 await checked('Visitor mutation denies guests, foreign origins, unknown fields and unsupported actions',async()=>{
   const path='/public/'+a.username+'/friend';
   assert.equal((await api(guest,path,'POST',{action:'send',requestKey:randomUUID()})).status,401);
   const cross=await b.context.request.post(base+'/api/member-profile'+path,{headers:{Origin:'https://foreign.invalid'},data:{action:'send',requestKey:randomUUID()}});assert.equal(cross.status(),403);
   for(const body of [{action:'block',requestKey:randomUUID()},{action:'send',requestKey:randomUUID(),targetId:a.id},{action:'send',requestKey:randomUUID(),verified:true}])assert.equal((await api(b.context,path,'POST',body)).status,400);
 });
 await checked('Exact retry after committed response loss does not duplicate; typed failure and stale state show no false success',async()=>{
   await api(a.context,'/friends','POST',{action:'remove',targetId:b.id,requestKey:randomUUID()});await visit(b.page,a.username);
   let first=true,key;
   await b.page.route('**/public/*/friend',async route=>{if(first){first=false;key=route.request().postDataJSON().requestKey;const response=await route.fetch();assert.equal(response.status(),200);await route.abort();}else{assert.equal(route.request().postDataJSON().requestKey,key);await route.continue();}});
   await b.page.getByRole('button',{name:'Add friend',exact:true}).click();await b.page.getByRole('button',{name:'Retry friend action'}).waitFor();await click(b.page,'Retry friend action');await b.page.unroute('**/public/*/friend');
   assert.equal((await db.query('select count(*)::int n from member_profile.http_receipts where owner_id=$1 and request_key=$2',[b.id,key])).rows[0].n,1);
   const changed=await api(b.context,'/public/'+a.username+'/friend','POST',{action:'cancel',requestKey:key});assert.equal(changed.status,409);assert.equal(changed.value.error.code,'REQUEST_KEY_REUSED');assert.equal((await api(b.context,'/public/'+a.username+'/relationship')).value.state,'outgoing');
   await b.page.route('**/public/*/friend',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'SERVICE_UNAVAILABLE'}})}));await b.page.getByRole('button',{name:'Cancel request'}).click();await b.page.getByRole('status').filter({hasText:'could not be confirmed'}).waitFor();assert.equal((await api(b.context,'/public/'+a.username+'/relationship')).value.state,'outgoing');await b.page.unroute('**/public/*/friend');
   await api(a.context,'/public/'+b.username+'/friend','POST',{action:'accept',requestKey:randomUUID()});await b.page.getByRole('button',{name:'Cancel request'}).click();await b.page.getByRole('status').filter({hasText:'changed'}).waitFor();await b.page.reload();assert.equal(await b.page.getByRole('button',{name:'Cancel request'}).count(),0);
 },'actual committed mutation, receipts and stale conflict; INJECTED response loss/HTTP 503');
 await checked('Identified blocking denies profile and minimal state; anonymous viewing remains public',async()=>{
   assert.equal((await api(a.context,'/friends','POST',{action:'block',targetId:b.id,requestKey:randomUUID()})).status,200);
   const res=await b.page.goto(base+'/u/'+a.username);assert.equal(res.status(),404);await b.page.getByRole('heading',{name:'Profile unavailable',exact:true}).waitFor();assert.equal((await api(b.context,'/public/'+a.username+'/relationship')).status,404);await visit(page,a.username);
   await api(a.context,'/friends','POST',{action:'unblock',targetId:b.id,requestKey:randomUUID()});await visit(b.page,a.username);
 });
 await checked('Private media attach/replacement/removal and block authorization are current on subsequent requests',async()=>{
   async function upload(color){const buffer=await sharp({create:{width:80,height:80,channels:4,background:color}}).png().toBuffer();const res=await a.context.request.post(base+'/api/member-profile/assets',{headers:{Origin:base},multipart:{file:{name:'avatar.png',mimeType:'image/png',buffer},kind:'avatar',crop:'null',requestKey:randomUUID()}});assert.equal(res.status(),200,await res.text());return res.json();}
   const first=await upload('#789045');assert.equal((await guest.request.get(base+first.readyPreview)).status(),404);
   await save(a,{avatarAssetId:first.assetId,avatarPreference:'custom'});assert.equal((await guest.request.get(base+first.readyPreview)).status(),200);await page.reload();assert.ok(await page.locator('img[src="'+first.readyPreview+'"]').count());
   const second=await upload('#547890');await save(a,{avatarAssetId:second.assetId,avatarPreference:'custom'});assert.equal((await guest.request.get(base+first.readyPreview)).status(),404);assert.equal((await guest.request.get(base+second.readyPreview)).status(),200);
   await api(a.context,'/friends','POST',{action:'block',targetId:b.id,requestKey:randomUUID()});assert.equal((await b.context.request.get(base+second.readyPreview)).status(),404);assert.equal((await guest.request.get(base+second.readyPreview)).status(),200);await api(a.context,'/friends','POST',{action:'unblock',targetId:b.id,requestKey:randomUUID()});
   // The optimizer cannot anonymously cache an attachment and bypass a later block.
   for(const context of [guest,b.context])assert.equal((await context.request.get(base+'/_next/image?url='+encodeURIComponent(second.readyPreview)+'&w=640&q=75')).status(),400);
   assert.equal((await guest.request.get(base+'/_next/image?url='+encodeURIComponent('/assets/accounts/auth-gaming-themed.webp')+'&w=640&q=75')).status(),200);
   const storageKey=(await db.query('select storage_key from member_profile.assets where id=$1',[second.assetId])).rows[0].storage_key;const direct=await fetch(authURL+'/storage/v1/object/profile-media/'+storageKey,{headers:{apikey:process.env.P2_SUPABASE_TEST_ANON_KEY,Authorization:'Bearer '+process.env.P2_SUPABASE_TEST_ANON_KEY}});assert.notEqual(direct.status,200);
   await save(a,{avatarAssetId:null,avatarPreference:'initials'});assert.equal((await guest.request.get(base+second.readyPreview)).status(),404);
 },'actual processing/Auth/private Storage/attachment access; moderation approval INJECTED test-only');
 await checked('Saved favourites order, full-library safe stats, deletion, Spotify and manual unverified links',async()=>{
   const catalog=(await api(a.context,'/catalog')).value;assert.ok(catalog.gameIds.length>=7);const ids=['valorant','cyberpunk','elden','rdr','hades',...catalog.gameIds.filter(id=>!['valorant','cyberpunk','elden','rdr','hades'].includes(id))].slice(0,7);
   const metadata=(await db.query('select game_id,provider,category from member_profile.catalog')).rows;
   const records=ids.map((gameId,i)=>{const game=metadata.find(item=>item.game_id===gameId);return{id:randomUUID(),gameId,provider:game.provider,gamertag:'PRIVATE_GAMERTAG',mode:'manual',status:'Playing',hours:i+1,completion:game.category==='FPS'?null:50,rank:'',favorite:true};});
   const old=await owner(a);const library=await api(a.context,'/library','PATCH',{records,expectedRevision:old.libraryRevision,requestKey:randomUUID()});assert.equal(library.status,200,JSON.stringify(library.value));
   await save(a,{favouriteGameIds:records.slice(0,6).reverse().map(r=>r.id),spotify:{kind:'track',id:'4uLU6hMCjMI75M1A2tKUQC'},socialLinks:[{provider:'github',label:'Synthetic profile',url:'https://github.com/infirals'}],gamingLinks:[{provider:'steam',handle:'Synthetic Steam',url:'https://steamcommunity.com/id/infirals'}]});
   const publicValue=(await api(guest,'/public/'+a.username)).value;assert.deepEqual(publicValue.favourites.map(r=>r.gameId),records.slice(0,6).reverse().map(r=>r.gameId));assert.equal(publicValue.stats.games,7);assert.equal(publicValue.stats.hours,28);assert.ok(!JSON.stringify(publicValue).includes('PRIVATE_GAMERTAG'));
   await visit(page,a.username);assert.equal(await page.locator('[data-library-game-card]').count(),6);assert.deepEqual(await page.locator('[data-library-game-card]').evaluateAll(cards=>cards.map(card=>card.getAttribute('aria-label').split(', self-reported')[0])),publicValue.favourites.map(game=>game.title));assert.ok((await page.locator('main').innerText()).includes('7 games'));assert.ok((await page.locator('main').innerText()).includes('Rank not set'));assert.ok((await page.locator('main').innerText()).includes('Unverified'));assert.equal(await page.locator('iframe[title="Selected Spotify music"]').count(),0);assert.equal(await page.getByRole('link',{name:'Open in Spotify'}).getAttribute('href'),'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC');
   await page.getByRole('button',{name:'Load Spotify player'}).click();const embed=await page.locator('iframe[title="Selected Spotify music"]').getAttribute('src');assert.ok(embed.startsWith('https://open.spotify.com/embed/track/'));assert.ok(!embed.includes('autoplay'));await page.reload();
   const latest=await owner(a);assert.equal((await api(a.context,'/library','PATCH',{records:records.slice(1),expectedRevision:latest.libraryRevision,requestKey:randomUUID()})).status,200);await page.reload();assert.equal(await page.locator('[data-library-game-card]').count(),5);
 });
 await checked('Desktop/tablet/320px mobile, maximum text/six cards, dark/light, keyboard tooltip Escape and share fallback',async()=>{
   const latest=await owner(a);await save(a,{displayName:'N'.repeat(60),bio:('BBBB '.repeat(100)).trim()+'!',favouriteGameIds:latest.library.slice(0,6).map(r=>r.id),character:{kind:'gallery',galleryId:'minecraft-steve',assetId:null}});
   for(const [width,height,mode] of [[1440,960,'light'],[1280,720,'light'],[900,900,'light'],[320,740,'dark']]){
     await save(a,{appearance:{mode,start:mode==='dark'?'#263d38':'#f1f1ed',end:mode==='dark'?'#374b3e':'#f9edbd'}});await page.setViewportSize({width,height});await visit(page,a.username);
     const geometry=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,title:document.querySelector('#glass-hero-title').getBoundingClientRect().bottom,bio:document.querySelector('[data-bio]').getBoundingClientRect().top}));assert.ok(geometry.scroll<=geometry.width,JSON.stringify(geometry));assert.ok(geometry.title<=geometry.bio,JSON.stringify(geometry));assert.equal(await page.locator('[data-library-game-card]').count(),6);
     const file=`p5-visitor-${width}-${mode}.png`;const method=await capture(page,width,height,file);visual.push({width,height,mode,geometry,file,method});
     if(width===320){await page.getByRole('button',{name:'Download profile unavailable'}).focus();assert.equal(await page.getByRole('button',{name:'Download profile unavailable'}).evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');await page.getByText('Profile download is not available yet.',{exact:false}).waitFor();await page.keyboard.press('Escape');assert.equal(await page.getByRole('button',{name:'Download profile unavailable'}).evaluate(el=>el===document.activeElement),true);}
   }
   await page.setViewportSize({width:1440,height:960});await visit(page,a.username);
   await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('unsupported')}}}));await page.getByRole('button',{name:'Share profile'}).click();assert.equal(await page.getByLabel('Profile link',{exact:true}).inputValue(),base+'/u/'+a.username);await page.getByLabel('Profile link',{exact:true}).focus();assert.equal(await page.getByLabel('Profile link',{exact:true}).evaluate(el=>el.selectionEnd-el.selectionStart), (base+'/u/'+a.username).length);
   await guest.grantPermissions(['clipboard-read','clipboard-write'],{origin:base});await page.reload();await page.getByRole('button',{name:'Share profile'}).click();await page.getByRole('status').filter({hasText:'Profile link copied.'}).waitFor();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),base+'/u/'+a.username);
   const touch=await browser.newContext({viewport:{width:768,height:1024},hasTouch:true,reducedMotion:'reduce'});contexts.push(touch);const tablet=await touch.newPage();await visit(tablet,a.username);assert.equal(await tablet.evaluate(()=>matchMedia('(pointer:coarse)').matches),true);assert.ok(await tablet.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));visual.push({width:768,height:1024,mode:'dark',file:'p5-visitor-touch-tablet.png',method:await capture(tablet,768,1024,'p5-visitor-touch-tablet.png')});
 },'actual saved maximum content/layout/keyboard/reduced-motion; INJECTED unavailable clipboard capability fallback');
 await checked('Canonical rename works; old URL unavailable; account disabled distinct from real outage/config failure',async()=>{
   const old=a.username,newName='p5_new_'+randomUUID().replaceAll('-','').slice(0,9);const rename=await api(a.context,'/username','POST',{username:newName,expectedUsername:old,requestKey:randomUUID()});assert.equal(rename.status,200);a.username=newName;
   assert.equal((await page.goto(base+'/u/'+old)).status(),404);await visit(page,newName);
   await page.getByRole('button',{name:'Share profile'}).click();await page.getByRole('status').filter({hasText:'Profile link copied.'}).waitFor();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),base+'/u/'+newName);
   await db.query('update member_profile.state set available=false where owner_id=$1',[a.id]);assert.equal((await page.goto(base+'/u/'+newName)).status(),404);await db.query('update member_profile.state set available=true where owner_id=$1',[a.id]);
   await db.query('revoke execute on function public.get_member_overview(text) from service_role');try{assert.equal((await page.goto(base+'/u/'+newName)).status(),503);await page.getByRole('heading',{name:'Profile service unavailable',exact:true}).waitFor();assert.equal((await api(guest,'/public/'+newName)).status,503);}finally{await db.query('grant execute on function public.get_member_overview(text) to service_role');}
   for(const [url,title,status] of [[process.env.P4_MISSING_CONFIG_URL,'Profile service unavailable',503],[process.env.P4_FEATURE_OFF_URL,'Profile unavailable',404]]){assert.equal((await page.goto(url+'/u/'+newName)).status(),status);await page.getByRole('heading',{name:title,exact:true}).waitFor();assert.equal(await page.locator('footer').count(),0);}
   await visit(page,newName);assert.equal((await guest.request.get(base+'/sitemap.xml')).status(),200);const pagesMap=await guest.request.get(base+'/sitemap-pages.xml');assert.equal(pagesMap.status(),200);assert.ok(!(await pagesMap.text()).includes('/u/'));
 });
}catch(error){failure=error;console.error(error.stack);await contexts.at(-1)?.pages()[0]?.screenshot({path:path.join(evidence,'p5-failure.png'),fullPage:true}).catch(()=>{});}
finally{
 for(const context of contexts)await context.close();await browser.close();
 for(const member of members){const assets=(await db.query('select storage_key from member_profile.assets where owner_id=$1',[member.id])).rows;if(assets.length)await admin.storage.from('profile-media').remove(assets.map(a=>a.storage_key));await admin.auth.admin.deleteUser(member.id);}
 await db.end();await fs.writeFile(path.join(evidence,'p5-browser-results-20261014.json'),JSON.stringify({date:'2026-10-14',passed:!failure,checks,visual,...(failure?{failure:failure.message}:{}),moderation:'INJECTED test-only approval; no production moderation/provider certification'},null,2)+'\n');
}
if(failure)process.exitCode=1;
