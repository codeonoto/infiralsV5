// Real Next HTTP -> verified Supabase Auth -> PostgreSQL -> private Storage.
// Moderation approval in this isolated server is INJECTED, never live policy proof.
import assert from 'node:assert/strict';
import {randomUUID,createHmac} from 'node:crypto';
import fs from 'node:fs/promises';
import pg from 'pg';
import sharp from 'sharp';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import {Repository} from '../src/lib/member-profile/repository.mjs';
import {Media} from '../src/lib/member-profile/media.mjs';
import {ProfileApi,testModeration} from '../src/lib/member-profile/api.mjs';
import {ProfileError} from '../src/lib/member-profile/errors.mjs';

const base=process.env.P3_API_TEST_URL,authURL=process.env.P2_SUPABASE_TEST_URL,dbURL=process.env.P2_SUPABASE_TEST_DB_URL;
if(process.env.P2_DISPOSABLE_TEST_WRITES!=='yes'||!base||!dbURL||!authURL) throw new Error('Explicit disposable P3 harness required');
for(const value of [base,authURL,dbURL]) assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(value).hostname));
const anonKey=process.env.P2_SUPABASE_TEST_ANON_KEY,serviceKey=process.env.P2_SUPABASE_TEST_SERVICE_KEY;
const opts={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(authURL,serviceKey,opts),anonymous=createClient(authURL,anonKey,opts);
const db=new pg.Client({connectionString:dbURL});await db.connect();
const repository=new Repository(process.env.P3_ADAPTER_TEST_DB_URL??dbURL),storage=admin.storage.from('profile-media');
const checks=[],members=[];let failed=false;
async function checked(name,fn,scope='real Next/Auth/SQL/Storage') {await fn();checks.push({name,result:'PASS',scope});console.log('PASS',name);}
async function req(member,path='',method='GET',body,extra={}) {
  const headers={...(member?{Authorization:'Bearer '+member.token}:{}),...(method!=='GET'?{Origin:base}:{}),...extra};
  let payload=body;
  if(body!==undefined&&!(body instanceof FormData)&&typeof body!=='string'){headers['Content-Type']='application/json';payload=JSON.stringify(body);}
  const url=path.startsWith('/api/')?base+path:base+'/api/member-profile'+(path?'/'+path:'');
  const response=await fetch(url,{method,headers,body:payload});
  assert.match(response.headers.get('cache-control')??'',/no-store/);
  const value=response.headers.get('content-type')?.includes('application/json')?await response.json():Buffer.from(await response.arrayBuffer());
  return {status:response.status,value,headers:response.headers};
}
async function success(member,path,method,body) {const r=await req(member,path,method,body);assert.equal(r.status,200,path+': '+JSON.stringify(r.value));return r.value;}
async function error(member,path,method,body,code,extra={}) {const r=await req(member,path,method,body,extra);assert.equal(r.value.error?.code,code,JSON.stringify(r.value));return r;}
const empty={displayName:'Synthetic P3',firstName:'PRIVATE_FIRST',lastName:'PRIVATE_LAST',dob:'2000-01-01',bio:'Real isolated API test',pronouns:'none',location:'',avatarAssetId:null,avatarPreference:'initials',character:{kind:'none',galleryId:null,assetId:null},appearance:{mode:'light',start:'#AABBCC',end:'#112233'},socialLinks:[],gamingLinks:[],favouriteGameIds:[],spotify:null};
async function save(member,p,expected,key=randomUUID()){return success(member,'','PATCH',{contractVersion:'member-profile-v2',profile:p,expectedRevision:expected,requestKey:key});}
async function current(member){return success(member,'','GET');}
async function saveCurrent(member,patch){const own=await current(member);return save(member,{...own.profile,...patch},own.profileRevision);}
function multipart(buffer,kind='avatar',key=randomUUID(),mime='image/png',rectangle=null) {
  const f=new FormData();f.set('file',new File([buffer],'input',{type:mime}));f.set('kind',kind);f.set('crop',JSON.stringify(rectangle));f.set('requestKey',key);return f;
}
const png=await sharp({create:{width:80,height:100,channels:4,background:{r:255,g:100,b:0,alpha:0.5}}}).png().toBuffer();
const assets=[];
try {
  for(let i=0;i<2;i++) {
    const tag=randomUUID().replaceAll('-','').slice(0,12),email=`p3-${tag}@example.invalid`,password=randomUUID()+'Ab1!';
    const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(created.error);
    const member={id:created.data.user.id,username:'p3_'+tag,email,password};members.push(member);
    member.client=createClient(authURL,anonKey,opts);const signed=await member.client.auth.signInWithPassword({email,password});assert.ifError(signed.error);member.token=signed.data.session.access_token;
    assert.ifError((await member.client.rpc('complete_account_profile',{p_username:member.username,p_marketing_opt_in:false,p_terms_accepted:true})).error);
  }
  const [a,b]=members;
  await checked('Real SSR cookie owner session and expired-session refresh traverse Next proxy',async()=>{
    let cookies=[];
    const cookieClient=createServerClient(authURL,anonKey,{cookies:{getAll:()=>cookies,setAll:values=>{for(const value of values){cookies=cookies.filter(c=>c.name!==value.name);cookies.push(value);}}}});
    const signed=await cookieClient.auth.signInWithPassword({email:a.email,password:a.password});assert.ifError(signed.error);
    const cookie=cookies.filter(c=>c.value).map(c=>c.name+'='+c.value).join('; ');
    const own=await req(null,'','GET',undefined,{Cookie:cookie});assert.equal(own.status,200);assert.equal(own.value.username,a.username);
    const session=signed.data.session,header=session.access_token.split('.')[0],payload=JSON.parse(Buffer.from(session.access_token.split('.')[1],'base64url').toString());
    payload.exp=Math.floor(Date.now()/1000)-10;
    const serialized=Buffer.from(JSON.stringify(payload)).toString('base64url');
    const expired=header+'.'+serialized+'.'+createHmac('sha256',process.env.P3_TEST_JWT_SECRET).update(header+'.'+serialized).digest('base64url');
    const value='base64-'+Buffer.from(JSON.stringify({...session,access_token:expired,expires_at:payload.exp})).toString('base64url');
    const name=cookies.find(c=>c.value).name.replace(/\.\d+$/,'');
    const chunks=[];for(let offset=0;offset<value.length;offset+=3180)chunks.push(`${name}.${chunks.length}=${value.slice(offset,offset+3180)}`);
    const refreshed=await req(null,'','GET',undefined,{Cookie:chunks.join('; ')});assert.equal(refreshed.status,200,JSON.stringify(refreshed.value));assert.ok(refreshed.headers.get('set-cookie'));
  });
  await checked('Owner GET has no writes; private defaults; anonymous and forged/expired sessions denied',async()=>{
    assert.equal((await current(a)).exists,false);await current(a);
    assert.equal((await db.query('select count(*)::int n from member_profile.state')).rows[0].n,0);
    await error(null,'','GET',undefined,'SESSION_EXPIRED');
    await error({...a,token:a.token.slice(0,-8)+'forgedXX'},'','GET',undefined,'SESSION_EXPIRED');
    const jwtPayload=JSON.parse(Buffer.from(serviceKey.split('.')[1],'base64url').toString());assert.equal(jwtPayload.role,'service_role');
    const header=a.token.split('.')[0],payload=JSON.parse(Buffer.from(a.token.split('.')[1],'base64url').toString());
    payload.exp=Math.floor(Date.now()/1000)-10;
    const serialized=Buffer.from(JSON.stringify(payload)).toString('base64url');
    const expired=header+'.'+serialized+'.'+createHmac('sha256',process.env.P3_TEST_JWT_SECRET).update(header+'.'+serialized).digest('base64url');
    await error({...a,token:expired},'','GET',undefined,'SESSION_EXPIRED');
  });
  await checked('First Save/preview share public allowlist and preview leaves no saved draft',async()=>{
    const preview=await success(a,'preview','POST',{profile:empty,expectedLibraryRevision:0});
    assert.equal((await current(a)).exists,false);
    const own=await save(a,empty,0);assert.equal(own.profileRevision,1);assert.equal(own.profile.dob,empty.dob);
    const publicValue=await success(null,'public/'+a.username,'GET');assert.deepEqual(publicValue,preview);
    for(const secret of ['dob','firstName','lastName','birthdayWishes','owner_id','email','receipts','library']) assert.equal(Object.hasOwn(publicValue,secret),false);
    assert.equal(JSON.stringify(publicValue).includes('PRIVATE'),false);
    await save(b,empty,0);
  });
  await checked('Atomic invalid/DOB/stale writes; normalized stable replay and key/body conflict',async()=>{
    const key=randomUUID();const one=await saveCurrent(a,{displayName:'Before replay'});
    const request={contractVersion:'member-profile-v2',profile:{...one.profile,displayName:' Cafe\u0301 '},expectedRevision:one.profileRevision,requestKey:key};
    const result=await success(a,'','PATCH',request);assert.equal(result.profile.displayName,'Café');
    await saveCurrent(a,{bio:'Later update'});
    assert.deepEqual(await success(a,'','PATCH',{...request,profile:{...request.profile,displayName:'Café'}}),result);
    await error(a,'','PATCH',{...request,profile:{...request.profile,displayName:'Different'}},'REQUEST_KEY_REUSED');
    await error(a,'','PATCH',{...request,requestKey:randomUUID()},'REVISION_CONFLICT');
    const own=await current(a);
    await error(a,'','PATCH',{...request,expectedRevision:own.profileRevision,requestKey:randomUUID(),profile:{...own.profile,dob:'2001-01-01'}},'DOB_CORRECTIONS_UNAVAILABLE');
    assert.equal((await current(a)).profile.dob,empty.dob);
    await error(a,'','PATCH',{...request,profile:{...own.profile,verificationExample:true}},'INVALID_REQUEST');
    await error(a,'','PATCH',{...request,ownerId:b.id},'INVALID_REQUEST');
  });
  await checked('Concurrent mutations admit one revision; durable admission survives failed Save',async()=>{
    const own=await current(a),before=(await db.query('select sum(used)::int n from member_profile.request_counters')).rows[0].n;
    const body={contractVersion:'member-profile-v2',profile:own.profile,expectedRevision:own.profileRevision};
    const results=await Promise.all([req(a,'','PATCH',{...body,requestKey:randomUUID()}),req(a,'','PATCH',{...body,requestKey:randomUUID()})]);
    assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
    const key=randomUUID();await error(a,'','PATCH',{...body,requestKey:key},'REVISION_CONFLICT');
    const admissions=(await db.query("select count(*)::int n from member_profile.operations where owner_id=$1 and operation='admission'",[a.id])).rows[0].n;
    assert.ok(admissions>0);assert.ok((await db.query('select sum(used)::int n from member_profile.request_counters')).rows[0].n>before);
  });
  await checked('Concurrent identical HTTP key/body replays one atomic mutation and original response',async()=>{
    const own=await current(a),request={contractVersion:'member-profile-v2',profile:{...own.profile,bio:'Concurrent identical receipt'},expectedRevision:own.profileRevision,requestKey:randomUUID()};
    const results=await Promise.all([req(a,'','PATCH',request),req(a,'','PATCH',request)]);
    assert.deepEqual(results.map(r=>r.status),[200,200]);assert.deepEqual(results[0].value,results[1].value);assert.equal((await current(a)).profileRevision,own.profileRevision+1);
  });
  await checked('Separate preferences/library revisions; manufactured proof/linked statistics rejected',async()=>{
    const own=await current(a);
    const pref=await success(a,'preferences','PATCH',{birthdayWishes:true,expectedRevision:0,requestKey:randomUUID()});assert.equal(pref.revision,1);
    assert.equal((await current(a)).profileRevision,own.profileRevision);
    const catalog=(await db.query("select * from member_profile.catalog where category<>'FPS' limit 1")).rows[0];
    const record={id:randomUUID(),gameId:catalog.game_id,provider:catalog.provider,gamertag:'Self-added',mode:'manual',status:'Playing',hours:12,completion:50,rank:'',favorite:true};a.record=record;
    const saved=await success(a,'library','PATCH',{records:[record],expectedRevision:0,requestKey:randomUUID()});assert.equal(saved.revision,1);
    for(const patch of [{mode:'linked'},{verified:true},{hours:100001},{hours:null,completion:101}]) await error(a,'library','PATCH',{records:[{...record,...patch}],expectedRevision:1,requestKey:randomUUID()},Object.hasOwn(patch,'verified')?'INVALID_REQUEST':'FIELD_INVALID');
    await error(b,'library','PATCH',{records:[record],expectedRevision:0,requestKey:randomUUID()},'FIELD_INVALID');
  });
  await checked('Favourite deletion prunes saved/public references; stale draft cannot resurrect',async()=>{
    const own=await saveCurrent(a,{favouriteGameIds:[a.record.id]});assert.equal((await success(null,'public/'+a.username,'GET')).favourites.length,1);
    const library=await success(a,'library','GET');
    await success(a,'library','PATCH',{records:[],expectedRevision:library.revision,requestKey:randomUUID()});
    assert.equal((await current(a)).profile.favouriteGameIds.length,0);assert.equal((await success(null,'public/'+a.username,'GET')).favourites.length,0);
    await error(a,'','PATCH',{contractVersion:'member-profile-v2',profile:own.profile,expectedRevision:(await current(a)).profileRevision,requestKey:randomUUID()},'FIELD_INVALID');
    await error(a,'preview','POST',{profile:own.profile,expectedLibraryRevision:library.revision},'REVISION_CONFLICT');
  });
  await checked('Canonical rename removes old API/login lookup while real sessions/email/refresh survive',async()=>{
    const old=a.username,next='p3_'+randomUUID().replaceAll('-','').slice(0,12);
    const result=await success(a,'username','POST',{username:next,expectedUsername:old,requestKey:randomUUID()});assert.equal(result.username,next);
    a.oldUsername=old;a.username=next;
    await error(null,'public/'+old,'GET',undefined,'UNAVAILABLE');
    const lookup=await admin.from('account_profiles').select('user_id').eq('username',old);assert.ifError(lookup.error);assert.equal(lookup.data.length,0);
    assert.equal((await current(a)).username,next);
    const signed=await a.client.auth.signInWithPassword({email:a.email,password:a.password});assert.ifError(signed.error);
    const refreshed=await a.client.auth.refreshSession();assert.ifError(refreshed.error);a.token=refreshed.data.session.access_token;
    await error(a,'username','POST',{username:old,expectedUsername:next,requestKey:randomUUID()},'RENAME_COOLDOWN');
    await error(b,'username','POST',{username:old,expectedUsername:b.username,requestKey:randomUUID()},'USERNAME_RESERVED');
  });
  await checked('Friend transitions/private groups enforce ownership and accepted membership',async()=>{
    a.sendRequest={action:'send',targetUsername:b.username,requestKey:randomUUID()};
    a.sendResult=await success(a,'friends','POST',a.sendRequest);
    await error(a,'friends','POST',{action:'accept',targetId:b.id,requestKey:randomUUID()},'REVISION_CONFLICT');
    await success(b,'friends','POST',{action:'accept',targetId:a.id,requestKey:randomUUID()});
    const group={id:randomUUID(),name:'Private contacts',friendIds:[b.id]};a.group=group;
    await success(a,'groups','PATCH',{groups:[group],expectedRevision:(await current(a)).groupsRevision,requestKey:randomUUID()});
    assert.equal((await success(b,'groups','GET')).groups.length,0);
    await error(b,'groups','PATCH',{groups:[{...group,friendIds:[a.id]}],expectedRevision:(await current(b)).groupsRevision,requestKey:randomUUID()},'FORBIDDEN');
  });
  await checked('Real upload normalizes avatar/character; private Storage direct access denied',async()=>{
    const key=randomUUID();const avatar=await success(a,'assets','POST',multipart(png,'avatar',key));assets.push(avatar.assetId);a.avatar=avatar;
    assert.deepEqual(await success(a,'assets','POST',multipart(png,'avatar',key)),avatar);
    await error(a,'assets','POST',multipart(png,'character',key),'REQUEST_KEY_REUSED');
    const image=await success(a,'/api/profile-media/'+avatar.assetId,'GET');const meta=await sharp(image).metadata();assert.equal(meta.width,512);assert.equal(meta.height,512);assert.equal(meta.exif,undefined);
    await error(b,'/api/profile-media/'+avatar.assetId,'GET',undefined,'UNAVAILABLE');await error(null,'/api/profile-media/'+avatar.assetId,'GET',undefined,'UNAVAILABLE');
    const character=await success(a,'assets','POST',multipart(png,'character'));assets.push(character.assetId);
    const charMeta=await sharp(await success(a,'/api/profile-media/'+character.assetId,'GET')).metadata();assert.equal(charMeta.width,80);assert.equal(charMeta.height,100);assert.equal(charMeta.hasAlpha,true);
    const row=(await db.query('select storage_key from member_profile.assets where id=$1',[avatar.assetId])).rows[0];
    for(const client of [anonymous,a.client,b.client]) assert.ok((await client.storage.from('profile-media').download(row.storage_key)).error);
    await saveCurrent(a,{avatarAssetId:avatar.assetId,avatarPreference:'custom',character:{kind:'custom',galleryId:null,assetId:character.assetId}});
    assert.ok((await success(null,'/api/profile-media/'+avatar.assetId,'GET')).length>0);
    await error(b,'','PATCH',{contractVersion:'member-profile-v2',profile:{...(await current(b)).profile,avatarAssetId:avatar.assetId,avatarPreference:'custom'},expectedRevision:(await current(b)).profileRevision,requestKey:randomUUID()},'FIELD_INVALID');
    await error(a,'assets','DELETE',{assetId:avatar.assetId,requestKey:randomUUID()},'FORBIDDEN');
    await error(b,'assets','DELETE',{assetId:avatar.assetId,requestKey:randomUUID()},'FORBIDDEN');
  });
  await checked('Identified blocking denies saved profile/media and prunes groups; anonymous limitation retained',async()=>{
    await success(a,'friends','POST',{action:'block',targetId:b.id,requestKey:randomUUID()});
    await error(b,'public/'+a.username,'GET',undefined,'UNAVAILABLE');await error(b,'/api/profile-media/'+a.avatar.assetId,'GET',undefined,'UNAVAILABLE');
    assert.ok((await success(null,'/api/profile-media/'+a.avatar.assetId,'GET')).length);
    assert.equal((await success(a,'groups','GET')).groups[0].friendIds.length,0);
    await error(b,'friends','POST',{action:'send',targetUsername:a.username,requestKey:randomUUID()},'FORBIDDEN');
    await success(a,'friends','POST',{action:'unblock',targetId:b.id,requestKey:randomUUID()});
  });
  await checked('MIME spoof/corruption/animation/dimension/crop/size rejection retains saved avatar',async()=>{
    await error(a,'assets','POST',multipart(png,'avatar',randomUUID(),'image/jpeg'),'FILE_UNSUPPORTED');
    await error(a,'assets','POST',multipart(Buffer.from('<svg/>'),'avatar'),'FILE_UNSUPPORTED');
    const broken=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(80)]);
    await error(a,'assets','POST',multipart(broken),'IMAGE_INVALID');
    await error(a,'assets','POST',multipart(png,'avatar',randomUUID(),'image/png',{left:50,top:0,width:80,height:80}),'IMAGE_INVALID');
    const huge=await sharp({create:{width:10001,height:1,channels:3,background:'red'}}).png().toBuffer();await error(a,'assets','POST',multipart(huge),'IMAGE_INVALID');
    const raw=Buffer.alloc(2*8*8*4,255);raw.fill(0,8*8*4);
    const animated=await sharp(raw,{raw:{width:8,height:16,channels:4,pageHeight:8}}).webp({loop:0,delay:[100,100]}).toBuffer();
    assert.equal((await sharp(animated,{animated:true}).metadata()).pages,2);
    await error(a,'assets','POST',multipart(animated,'avatar',randomUUID(),'image/webp'),'IMAGE_INVALID');
    await error(a,'assets','POST',multipart(Buffer.alloc(10485761),'avatar'),'FILE_TOO_LARGE');
    assert.equal((await current(a)).profile.avatarAssetId,a.avatar.assetId);
  });
  await checked('Replacement Save claims/deletes/acknowledges old image; stale attachment fails',async()=>{
    const own=await current(a),replacement=await success(a,'assets','POST',multipart(png));assets.push(replacement.assetId);
    await saveCurrent(a,{avatarAssetId:replacement.assetId,avatarPreference:'custom'});
    assert.equal((await db.query('select status from member_profile.assets where id=$1',[a.avatar.assetId])).rows[0].status,'deleted');
    await error(null,'/api/profile-media/'+a.avatar.assetId,'GET',undefined,'UNAVAILABLE');
    await error(a,'','PATCH',{contractVersion:'member-profile-v2',profile:own.profile,expectedRevision:(await current(a)).profileRevision,requestKey:randomUUID()},'FIELD_INVALID');
  });
  await checked('Strict URL/Spotify/provider schemas; disconnect preserves Auth identity',async()=>{
    const own=await current(a),request={contractVersion:'member-profile-v2',expectedRevision:own.profileRevision,requestKey:randomUUID()};
    for(const url of ['https://github.com/settings','https://github.com/user?token=x','https://user:pass@github.com/user','javascript:alert(1)']) await error(a,'','PATCH',{...request,profile:{...own.profile,socialLinks:[{provider:'github',label:'Profile',url}]}},'FIELD_INVALID');
    await error(a,'','PATCH',{...request,profile:{...own.profile,spotify:{kind:'iframe',id:'arbitrary'}}},'FIELD_INVALID');
    await error(a,'connections/instagram/start','POST',{},'PROVIDER_UNAVAILABLE');
    const callback = await req(a,'connections/steam/callback','GET');
    assert.equal(callback.status,400); // Missing state/browser binding cannot authorize.
    await success(a,'connections/disconnect','POST',{provider:'steam',requestKey:randomUUID()});
    assert.ifError((await a.client.auth.getUser(a.token)).error);
  });
  await checked('Friend intent replay survives peer rename without re-resolving old alias',async()=>{
    const old=b.username,next='p3_'+randomUUID().replaceAll('-','').slice(0,12);
    await success(b,'username','POST',{username:next,expectedUsername:old,requestKey:randomUUID()});b.username=next;
    assert.deepEqual(await success(a,'friends','POST',a.sendRequest),a.sendResult);
    await error(a,'friends','POST',{...a.sendRequest,targetUsername:next},'REQUEST_KEY_REUSED');
  });
  await checked('Cross-origin/unknown/malformed/oversized bodies fail; no raw errors',async()=>{
    const own=await current(a),request={contractVersion:'member-profile-v2',profile:own.profile,expectedRevision:own.profileRevision,requestKey:randomUUID()};
    await error(a,'','PATCH',request,'FORBIDDEN',{Origin:'https://attacker.invalid'});
    await error(a,'','PATCH','{','INVALID_REQUEST',{'Content-Type':'application/json'});
    await error(a,'','PATCH',' '.repeat(16385),'FILE_TOO_LARGE',{'Content-Type':'application/json'});
    await error(a,'','PATCH',{...request,profile:{...own.profile,bio:'\u0000'}},'FIELD_INVALID');
    await error(a,'','PATCH',{...request,profile:{...own.profile,appearance:{...own.profile.appearance,mode:'evil'}}},'FIELD_INVALID');
  });
  await checked('Missing budgets and unavailable account fail closed without false missing rows',async()=>{
    await db.query('alter function member_profile.verify_member() rename to temporarily_unavailable_member');
    try { await error(a,'','GET',undefined,'SERVICE_UNAVAILABLE'); }
    finally { await db.query('alter function member_profile.temporarily_unavailable_member() rename to verify_member'); }
    await db.query('update member_profile.budgets set requests_global_hour=null');
    assert.equal((await current(a)).exists,true);
    const own=await current(a);await error(a,'','PATCH',{contractVersion:'member-profile-v2',profile:own.profile,expectedRevision:own.profileRevision,requestKey:randomUUID()},'SERVICE_UNAVAILABLE');
    await db.query('update member_profile.budgets set requests_global_hour=100000');
    await db.query('update member_profile.state set available=false where owner_id=$1',[a.id]);
    await error(a,'','GET',undefined,'UNAVAILABLE');await error(null,'public/'+a.username,'GET',undefined,'UNAVAILABLE');
    await db.query('update member_profile.state set available=true where owner_id=$1',[a.id]);
  });
  await checked('HTTP cancel/decline/remove transitions preserve private group membership rules',async()=>{
    const action=(member,op,target)=>success(member,'friends','POST',{action:op,...(op==='send'?{targetUsername:target.username}:{targetId:target.id}),requestKey:randomUUID()});
    await action(a,'send',b);await action(a,'cancel',b);
    await action(a,'send',b);await action(b,'decline',a);
    await action(a,'send',b);await action(b,'accept',a);await action(a,'remove',b);
    assert.equal((await success(a,'friends','GET')).friends[0].status,'removed');
  });
  await checked('Actual HTTP request quota failure retains admission and saved content',async()=>{
    const own=await current(a),used=Number((await db.query("select used from member_profile.request_counters where scope=$1 and window_start=date_trunc('hour',now())",[a.id])).rows[0].used);
    await db.query('update member_profile.budgets set requests_per_member_hour=$1',[used+1]);
    const request={contractVersion:'member-profile-v2',profile:{...own.profile,bio:'Must not persist under quota'},expectedRevision:own.profileRevision,requestKey:randomUUID()};
    try {
      await error(a,'','PATCH',request,'RATE_LIMITED');
      assert.equal((await current(a)).profile.bio,own.profile.bio);
      assert.equal(Number((await db.query("select used from member_profile.request_counters where scope=$1 and window_start=date_trunc('hour',now())",[a.id])).rows[0].used),used+1);
    } finally { await db.query('update member_profile.budgets set requests_per_member_hour=10000'); }
    await success(a,'','PATCH',request);
  });
  await checked('Concurrent HTTP storage reservations respect global bytes; rejected attempt cannot attach',async()=>{
    const used=Number((await db.query("select coalesce(sum(reserved_bytes),0) n from member_profile.assets where status<>'deleted'")).rows[0].n);
    const ceiling=used+4194304;await db.query('update member_profile.budgets set storage_global_bytes=$1',[ceiling]);
    let results;
    try {
      results=await Promise.all([req(a,'assets','POST',multipart(png,'character')),req(b,'assets','POST',multipart(png,'character'))]);
      assert.equal(results.filter(r=>r.status===200).length,1);
      assert.ok(results.some(r=>['RATE_LIMITED','REVISION_CONFLICT'].includes(r.value.error?.code)));
      assert.ok(Number((await db.query("select coalesce(sum(reserved_bytes),0) n from member_profile.assets where status<>'deleted'")).rows[0].n)<=ceiling);
    } finally { await db.query('update member_profile.budgets set storage_global_bytes=100000000'); }
    for(let i=0;i<results.length;i++)if(results[i].status===200){
      const input={assetId:results[i].value.assetId,requestKey:randomUUID()};
      const result=await success([a,b][i],'assets','DELETE',input);
      assert.deepEqual(await success([a,b][i],'assets','DELETE',input),result);
      await error([a,b][i],'assets','DELETE',{...input,assetId:randomUUID()},'REQUEST_KEY_REUSED');
    }
  });
  await checked('P3 private wrappers/receipts remain unavailable to anonymous/direct member RPCs',async()=>{
    for(const signature of ['verify_member()','verify_session(uuid)','lock_request()','preview_profile(jsonb,bigint)','remove_staging(uuid,uuid)']) {
      const row=(await db.query("select has_function_privilege('anon',$1,'execute') anon,has_function_privilege('authenticated',$1,'execute') member",['member_profile.'+signature])).rows[0];assert.equal(row.anon,false);assert.equal(row.member,false);
    }
    assert.equal((await db.query("select has_table_privilege('authenticated','member_profile.http_receipts','select') allowed")).rows[0].allowed,false);
    assert.ok((await a.client.schema('member_profile').from('http_receipts').select('*')).error);
  });

  // Failure injection exercises the SAME adapter against REAL disposable DB/Storage.
  // These calls are not Next HTTP or live moderation evidence.
  const config={enabled:true,authURL,anonKey,origin:base};
  const makeApi=(media,repo=repository,cfg=config)=>new ProfileApi(repo,media,cfg);
  async function injected(api,path,method,body){const headers={Authorization:'Bearer '+a.token,Origin:base};if(!(body instanceof FormData)&&body!==undefined){headers['Content-Type']='application/json';body=JSON.stringify(body);}const response=await api.handle(new Request(base+'/api/member-profile',{method,headers,body}),path);return {status:response.status,value:await response.json()};}
  await checked('Injected moderation reject/outage and absent policy retain attachment',async()=>{
    const own=await current(a);
    for(const [moderation,code] of [[testModeration('reject'),'MODERATION_REJECTED'],[testModeration('outage'),'SERVICE_UNAVAILABLE'],[null,'SERVICE_UNAVAILABLE']]) {
      const result=await injected(makeApi(new Media(repository,storage,moderation)),'assets','POST',multipart(png));assert.equal(result.value.error.code,code);
    }
    assert.equal((await current(a)).profile.avatarAssetId,own.profile.avatarAssetId);
  },'injected policy outcomes; real SQL/Storage');
  await checked('Injected storage upload/finalization failures leave no lost attachment or untracked quota',async()=>{
    const own=await current(a);
    const failingStorage={upload:async()=>({error:true}),remove:storage.remove.bind(storage)};
    assert.equal((await injected(makeApi(new Media(repository,failingStorage,testModeration('approve'))),'assets','POST',multipart(png))).status,503);
    const call=repository.call.bind(repository);repository.call=async (...args)=>{if(args[2]==='finalize_asset') throw new ProfileError('SERVICE_UNAVAILABLE');return call(...args);};
    try {assert.equal((await injected(makeApi(new Media(repository,storage,testModeration('approve'))),'assets','POST',multipart(png))).status,503);}finally{repository.call=call;}
    assert.equal((await current(a)).profile.avatarAssetId,own.profile.avatarAssetId);
  },'injected upload/finalize failures; real SQL/Storage');
  await checked('Injected deletion failure stays delete_pending/charged and retry acknowledges safely',async()=>{
    const staged=await success(a,'assets','POST',multipart(png));assets.push(staged.assetId);
    const media=new Media(repository,{remove:async()=>({error:true})},testModeration('approve'));
    const result=await injected(makeApi(media),'assets','DELETE',{assetId:staged.assetId,requestKey:randomUUID()});assert.equal(result.value.cleanupPending,true);
    const row=(await db.query('select status,reserved_bytes from member_profile.assets where id=$1',[staged.assetId])).rows[0];assert.equal(row.status,'delete_pending');assert.ok(Number(row.reserved_bytes)>0);
    const own=await current(a);await error(a,'','PATCH',{contractVersion:'member-profile-v2',profile:{...own.profile,avatarPreference:'custom',avatarAssetId:staged.assetId},expectedRevision:own.profileRevision,requestKey:randomUUID()},'FIELD_INVALID');
    await new Media(repository,storage,testModeration('approve')).sweep(a.id,randomUUID());
    assert.equal((await db.query('select status from member_profile.assets where id=$1',[staged.assetId])).rows[0].status,'deleted');
  },'injected deletion failure; real SQL/Storage retry');
  await checked('Feature-off/missing Auth/DB configuration/outage return truthful unavailable',async()=>{
    const media=new Media(repository,storage,null);
    assert.equal((await injected(makeApi(media,repository,{...config,enabled:false}),'','GET')).status,404);
    assert.equal((await injected(makeApi(media,repository,{...config,authURL:null}),'','GET')).status,503);
    const unavailable={transaction:async()=>{throw new Error('private database failure');}};
    const result=await injected(makeApi(media,unavailable),'','GET');assert.equal(result.value.error.code,'SERVICE_UNAVAILABLE');assert.equal(JSON.stringify(result.value).includes('private database'),false);
  },'injected configuration/backend outage');
  await checked('Revoked actual Auth session cannot read/mutate through P3',async()=>{
    assert.ifError((await b.client.auth.signOut()).error);
    await error(b,'','GET',undefined,'SESSION_EXPIRED');
  });
} catch(error) {failed=true;console.error('P3 check failed:',error.message);}
finally {
  for(const member of members) {
    const paths=(await db.query('select storage_key from member_profile.assets where owner_id=$1',[member.id])).rows.map(r=>r.storage_key);
    if(paths.length){const removed=await storage.remove(paths);if(removed.error)failed=true;}
    const deleted=await admin.auth.admin.deleteUser(member.id);if(deleted.error)failed=true;
  }
  await db.end();await repository.close();
  await fs.writeFile(new URL('p3-api-results-20261014.json',new URL('../'+(process.env.PROFILE_TEST_EVIDENCE_DIR||'docs/accounts/profile/evidence')+'/',import.meta.url)),JSON.stringify({date:'2026-10-14',passed:!failed,checks,environment:`Real Next production server ${new URL(base).port}; disposable actual Auth/PostgreSQL/PostgREST/Storage; local S3 backing store`,moderation:'Injected approval/rejection/outage only. No live moderation readiness or provider/SMTP proof.',cleanup:'Only synthetic members/objects removed; services stopped by harness'},null,2)+'\n');
}
process.exitCode=failed?1:0;
