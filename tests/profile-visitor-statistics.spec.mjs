// Real isolated Auth -> API -> database projection -> visitor browser charts.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import pg from 'pg';
const base=process.env.P3_API_TEST_URL,auth=process.env.P2_SUPABASE_TEST_URL;
assert.equal(process.env.P2_DISPOSABLE_TEST_WRITES,'yes');
for(const value of [base,auth])assert.equal(new URL(value).hostname,'127.0.0.1');
const {chromium}=await import(pathToFileURL(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);
const browser=await chromium.launch({channel:'msedge',headless:true});
const admin=createClient(auth,process.env.P2_SUPABASE_TEST_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const username='stats_'+randomUUID().replaceAll('-','').slice(0,12),password=randomUUID()+'Ab1!',email=username+'@example.invalid';
let id;const checks=[];const evidence='docs/accounts/profile/evidence';
try{
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(created.error);id=created.data.user.id;
 let cookies=[];
 const client=createServerClient(auth,process.env.P2_SUPABASE_TEST_ANON_KEY,{cookies:{getAll:()=>cookies,setAll:values=>{for(const value of values){cookies=cookies.filter(c=>c.name!==value.name);cookies.push(value);}}}});
 assert.ifError((await client.auth.signInWithPassword({email,password})).error);
 assert.ifError((await client.rpc('complete_account_profile',{p_username:username,p_marketing_opt_in:false,p_terms_accepted:true})).error);
 const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
 await context.addCookies(cookies.filter(c=>c.value).map(({name,value})=>({name,value,url:base,sameSite:'Lax'})));
 async function api(part='',method='GET',body){const r=await context.request.fetch(base+'/api/member-profile'+part,{method,headers:{Origin:base},...(body?{data:body}:{})});assert.equal(r.status(),200,await r.text());return r.json();}
 let owner=await api();
 owner=await api('','PATCH',{contractVersion:'member-profile-v2',profile:{...owner.profile,displayName:'Synthetic statistics member',firstName:'PRIVATE_FIRST',lastName:'PRIVATE_LAST',dob:'2000-01-01'},expectedRevision:owner.profileRevision,requestKey:randomUUID()});
 const catalog=await api('/catalog');
 const ids=['valorant','cyberpunk','elden','rdr','hades',...catalog.gameIds.filter(id=>!['valorant','cyberpunk','elden','rdr','hades'].includes(id))].slice(0,7);
 const db=new pg.Client({connectionString:process.env.P2_SUPABASE_TEST_DB_URL});await db.connect();
 const gameCatalog=(await db.query('select game_id,provider,category from member_profile.catalog')).rows;await db.end();
 const records=ids.map((gameId,index)=>{const game=gameCatalog.find(game=>game.game_id===gameId);return {id:randomUUID(),gameId,provider:game.provider,gamertag:'PRIVATE_GAMERTAG',mode:'manual',status:'Playing',hours:index+1,completion:game.category==='FPS'?null:50,rank:'',favorite:false};});
 await api('/library','PATCH',{records,expectedRevision:owner.libraryRevision,requestKey:randomUUID()});owner=await api();
 const guest=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'}),page=await guest.newPage();
 const publicResponse=await guest.request.get(base+'/api/member-profile/public/'+username);assert.equal(publicResponse.status(),200);const value=await publicResponse.json();
 assert.equal(value.gameActivities.available,true);assert.equal(value.gameActivities.records.length,7);assert.equal(value.favourites.length,0);assert.equal(value.stats.hours,28);
 for(const record of value.gameActivities.records){assert.ok(Object.keys(record).every(key=>['category','completion','gameId','hours','title','rank','rankSystem','icon','art','mobile','categories'].includes(key)));assert.equal(typeof record.rank,'string');}
 assert.ok(!JSON.stringify(value).includes('PRIVATE'));checks.push('Full-library metrics include non-favourites and exclude private identity/gamertags/row IDs');
 await page.goto(base+'/u/'+username);await page.locator('[aria-label="Variety Games stats"]').waitFor();
 await page.getByText('Total playtime',{exact:true}).waitFor();const radar=page.getByRole('img',{name:/FPS:.* games,.* hours/});await radar.waitFor();
 assert.ok(!(await page.locator('main').innerText()).includes('Game activities are not available yet'));
 assert.ok((await radar.getAttribute('aria-label')).includes('FPS:'));checks.push('Visitor renders shared Overview Stats sub-cards and Game Activities radar without selected favourites');
 for(const size of [{width:1440,height:960},{width:390,height:844},{width:320,height:740}]){
  await page.setViewportSize(size);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:path.join(evidence,`visitor-statistics-${size.width}.png`),fullPage:true});
 }
 checks.push('Desktop and mobile charts render without horizontal overflow');
 await api('/library','PATCH',{records:[],expectedRevision:owner.libraryRevision,requestKey:randomUUID()});
 await page.reload();await page.getByRole('heading',{name:'Stats',exact:true}).waitFor();assert.equal(await page.getByRole('img',{name:/Interactive running averages/}).count(),0);assert.equal(await page.getByText('No games added.',{exact:true}).count(),2);checks.push('Removing games refreshes public charts to truthful visitor empty states');
 await fs.writeFile(path.join(evidence,'visitor-statistics-20261015.json'),JSON.stringify({date:'2026-10-15',passed:true,checks,scope:'Disposable real Auth/API/Postgres/browser; no hosted member writes'},null,2)+'\n');
 console.log('PASS visitor statistics:',checks.join('; '));
}finally{if(id)await admin.auth.admin.deleteUser(id);await browser.close();}
