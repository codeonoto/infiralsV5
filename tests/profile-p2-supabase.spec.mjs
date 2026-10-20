// Optional P2 service gate. Writes ONLY to an explicitly configured disposable loopback stack.
// No .env loading, no hosted URLs, no production fallback, no automatic migration application.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';

const base=process.env.P2_SUPABASE_TEST_URL;
const dbUrl=process.env.P2_SUPABASE_TEST_DB_URL;
const anonKey=process.env.P2_SUPABASE_TEST_ANON_KEY;
const serverKey=process.env.P2_SUPABASE_TEST_SERVICE_KEY;
const allow=process.env.P2_DISPOSABLE_TEST_WRITES==='yes';
if(!base||!dbUrl||!anonKey||!serverKey||!allow) throw new Error('P2 local Supabase gate requires explicit P2_* settings and P2_DISPOSABLE_TEST_WRITES=yes; no .env fallback.');
for(const value of [base,dbUrl]) {
  const url=new URL(value);
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname),'Only an isolated loopback Supabase stack is permitted.');
}
assert.equal(new URL(base).protocol,'http:');
assert.ok(['postgres:','postgresql:'].includes(new URL(dbUrl).protocol));
const options={auth:{persistSession:false,autoRefreshToken:false}};
const server=createClient(base,serverKey,options), anonymous=createClient(base,anonKey,options);
const db=new pg.Client({connectionString:dbUrl});
const members=[], objects=[], checks=[];
async function checked(name,fn) {await fn(); checks.push({name,result:'PASS'}); console.log('PASS',name);}
async function sql(role,id,text,args=[]) {
  await db.query('begin');
  try {
    await db.query(`set local role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub',$1,true)",[id??'']);
    const result=await db.query(text,args); await db.query('commit'); return result;
  } catch(error) {await db.query('rollback');throw error;}
}
let failed=false;
try {
  await db.connect();
  const schema=(await db.query("select to_regprocedure('member_profile.save_profile(jsonb,bigint,uuid)') f")).rows[0].f;
  assert.ok(schema,'Apply the reviewed P2 migration to this disposable stack first; this script never applies migrations.');
  // Budgets must be explicitly configured in the disposable environment by its operator.
  const limits=(await db.query('select requests_per_member_hour from member_profile.budgets')).rows[0];
  assert.ok(limits.requests_per_member_hour,'Configure synthetic test budgets first.');
  for(let i=0;i<2;i++) {
    const tag=randomUUID().replaceAll('-','').slice(0,12), email=`p2-${tag}@example.invalid`,password=randomUUID()+'Ab1!';
    const created=await server.auth.admin.createUser({email,password,email_confirm:true}); assert.ifError(created.error);
    const user=created.data.user; members.push({id:user.id,username:'p2_'+tag,email,password});
    const client=createClient(base,anonKey,options);
    const signed=await client.auth.signInWithPassword({email,password}); assert.ifError(signed.error);
    const verified=await client.auth.getUser(signed.data.session.access_token); assert.ifError(verified.error);assert.equal(verified.data.user.id,user.id);
    const onboard=await client.rpc('complete_account_profile',{p_username:members[i].username,p_marketing_opt_in:false,p_terms_accepted:true}); assert.ifError(onboard.error);
    members[i].client=client;
  }
  const [a,b]=members;
  const input={displayName:'Synthetic P2',firstName:'PRIVATE',lastName:'PRIVATE',dob:'2000-01-01',bio:'Disposable test',pronouns:'none',location:'',avatarAssetId:null,avatarPreference:'initials',character:{kind:'none',galleryId:null,assetId:null},appearance:{mode:'light',start:'#AABBCC',end:'#112233'},socialLinks:[],gamingLinks:[],favouriteGameIds:[],spotify:null};
  await checked('Real Auth identities onboard; SQL owner contexts isolate records',async()=>{
    await sql('authenticated',a.id,'select member_profile.save_profile($1,0,$2)',[JSON.stringify(input),randomUUID()]);
    await sql('authenticated',b.id,'select member_profile.save_profile($1,0,$2)',[JSON.stringify(input),randomUUID()]);
    for(const table of ['content','state','preferences','library','favourites','groups','group_members','operations']) assert.equal((await sql('authenticated',b.id,`select * from member_profile.${table} where owner_id=$1`,[a.id])).rowCount,0);
  });
  await checked('Actual PostgREST public RPC allowlists private fields',async()=>{
    const result=await anonymous.rpc('get_member_overview',{username:a.username}); assert.ifError(result.error);
    assert.equal(result.data.displayName,'Synthetic P2');assert.equal(JSON.stringify(result.data).includes('PRIVATE'),false);
    assert.equal(Object.hasOwn(result.data,'dob'),false);
    const direct=await anonymous.from('account_profiles').select('*'); assert.ok(direct.error);
    // Private schema is intentionally absent from PostgREST exposed schemas.
    const hidden=await a.client.schema('member_profile').from('content').select('*'); assert.ok(hidden.error);
    const own=await a.client.from('account_profiles').select('username');assert.ifError(own.error);assert.equal(own.data.length,1);assert.equal(own.data[0].username,a.username);
    const foreign=await b.client.from('account_profiles').select('username').eq('user_id',a.id);assert.ifError(foreign.error);assert.equal(foreign.data.length,0);
    const write=await b.client.from('account_profiles').update({username:'forged_owner'}).eq('user_id',a.id);assert.ok(write.error);
  });
  const image=await fs.readFile(new URL('../public/assets/profile-design/characters/minecraft-alex.webp',import.meta.url));
  const key=a.id+'/'+randomUUID()+'.webp';objects.push(key);
  await checked('Actual private Storage denies anon/member writes, reads and lists',async()=>{
    const bucket=await server.storage.getBucket('profile-media');assert.ifError(bucket.error);assert.equal(bucket.data.public,false);
    const uploaded=await server.storage.from('profile-media').upload(key,image,{contentType:'image/webp'});assert.ifError(uploaded.error);
    for(const client of [anonymous,a.client,b.client]) {
      const download=await client.storage.from('profile-media').download(key);assert.ok(download.error);
      const upload=await client.storage.from('profile-media').upload(a.id+'/'+randomUUID()+'.webp',image,{contentType:'image/webp'});assert.ok(upload.error);
      const list=await client.storage.from('profile-media').list(a.id);assert.ok(list.error||list.data.length===0);
      const removed=await client.storage.from('profile-media').remove([key]);assert.ok(removed.error||removed.data.length===0);
      const retained=await server.storage.from('profile-media').download(key);assert.ifError(retained.error);
    }
    const privileged=await server.storage.from('profile-media').download(key);assert.ifError(privileged.error);
    const publicURL=anonymous.storage.from('profile-media').getPublicUrl(key).data.publicUrl;
    assert.notEqual((await fetch(publicURL)).status,200);
  });
  await checked('Forged bearer token cannot impersonate another member through Auth/API/Storage',async()=>{
    const session=await b.client.auth.getSession();const token=session.data.session.access_token;
    const parts=token.split('.');const payload=JSON.parse(Buffer.from(parts[1],'base64url').toString());payload.sub=a.id;
    parts[1]=Buffer.from(JSON.stringify(payload)).toString('base64url');const forged=parts.join('.');
    const auth=await anonymous.auth.getUser(forged);assert.ok(auth.error);
    const client=createClient(base,anonKey,{...options,global:{headers:{Authorization:'Bearer '+forged}}});
    const rest=await client.from('account_profiles').select('username');assert.ok(rest.error);
    const storage=await client.storage.from('profile-media').download(key);assert.ok(storage.error);
  });
  await checked('Canonical rename keeps real sessions, refresh and email/password login working',async()=>{
    const old=a.username,next='r_'+randomUUID().replaceAll('-','').slice(0,16);
    await sql('authenticated',a.id,'select member_profile.rename_username($1,$2,$3)',[next,old,randomUUID()]);
    const oldPublic=await anonymous.rpc('get_member_overview',{username:old});assert.ifError(oldPublic.error);assert.equal(oldPublic.data,null);
    const nextPublic=await anonymous.rpc('get_member_overview',{username:next});assert.ifError(nextPublic.error);assert.equal(nextPublic.data.username,next);
    const oldLookup=await server.from('account_profiles').select('user_id').eq('username',old);assert.ifError(oldLookup.error);assert.equal(oldLookup.data.length,0);
    const newLookup=await server.from('account_profiles').select('user_id').eq('username',next);assert.ifError(newLookup.error);assert.equal(newLookup.data[0].user_id,a.id);
    const current=await a.client.auth.getUser();assert.ifError(current.error);assert.equal(current.data.user.id,a.id);
    const refreshed=await a.client.auth.refreshSession();assert.ifError(refreshed.error);assert.equal(refreshed.data.user.id,a.id);
    const emailLogin=createClient(base,anonKey,options);const signed=await emailLogin.auth.signInWithPassword({email:a.email,password:a.password});assert.ifError(signed.error);assert.equal(signed.data.user.id,a.id);
    const bad=await emailLogin.auth.signInWithPassword({email:a.email,password:'incorrect-'+randomUUID()});assert.ok(bad.error);
    a.username=next;
  });
  await checked('Actual block and unavailable public RPC behaviour',async()=>{
    await sql('authenticated',a.id,'select member_profile.friend_action($1,$2,$3)',['block',b.id,randomUUID()]);
    const blocked=await b.client.rpc('get_member_overview',{username:a.username});assert.ifError(blocked.error);assert.equal(blocked.data,null);
    const publicResult=await anonymous.rpc('get_member_overview',{username:a.username});assert.ifError(publicResult.error);assert.ok(publicResult.data);
    await db.query('update member_profile.state set available=false where owner_id=$1',[a.id]);
    const unavailable=await anonymous.rpc('get_member_overview',{username:a.username});assert.ifError(unavailable.error);assert.equal(unavailable.data,null);
  });
} catch(error) {failed=true;console.error('P2 service gate failed:',error.message);}
finally {
  // Only random synthetic objects/users created in THIS guarded disposable run.
  if(objects.length) {
    const result=await server.storage.from('profile-media').remove(objects);if(result.error) failed=true;
    for(const key of objects) {const absent=await server.storage.from('profile-media').download(key);if(!absent.error)failed=true;}
  }
  for(const member of members) {
    const result=await server.auth.admin.deleteUser(member.id);if(result.error) failed=true;
    const absent=await server.auth.admin.getUserById(member.id);if(absent.data.user)failed=true;
  }
  await db.end();
  const evidence={date:'2026-10-14',environment:'Explicitly configured disposable loopback Supabase Auth/PostgREST/Storage services',checks,passed:!failed,limits:'SQL owner probes use auth.uid context from real verified Auth identities; they are not private-schema PostgREST RPC tests. Storage/public/account RPCs and forged-token checks use actual bearer tokens. Local sessions, refresh and email/password login tested; production sessions, SMTP email delivery/recovery and providers not tested.'};
  await fs.writeFile(new URL('p2-supabase-service-results-20261014.json',new URL('../'+(process.env.PROFILE_TEST_EVIDENCE_DIR||'docs/accounts/profile/evidence')+'/',import.meta.url)),JSON.stringify(evidence,null,2)+'\n');
}
process.exitCode=failed?1:0;
