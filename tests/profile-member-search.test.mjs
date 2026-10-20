// Isolated database proof. No .env files, hosted data, browser or real accounts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {randomUUID} from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import {Repository} from '../src/lib/member-profile/repository.mjs';
import {ProfileApi} from '../src/lib/member-profile/api.mjs';
import {defaultProfileAvatar} from '../src/lib/profile-avatar.mjs';
import {memberSearchInput,searchMembers} from '../src/lib/member-profile/member-search.mjs';

test('member search validates bounded literal username prefixes and pagination',()=>{
 assert.deepEqual(memberSearchInput({query:' @DeMo_ ',page:1}),{query:'demo_',page:1});
 for(const input of [{query:'d'},{query:'demo%'},{query:'de mo'},{query:'demo',page:-1},{query:'demo',page:1.5},{query:'demo',page:1001},{query:'demo',email:true},{query:'x'.repeat(25)}]) assert.throws(()=>memberSearchInput(input));
});

test('member search protects identity data and public visibility in a disposable database',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-member-search-'));
 const portServer=net.createServer();await new Promise(resolve=>portServer.listen(0,'127.0.0.1',resolve));const port=portServer.address().port;await new Promise(resolve=>portServer.close(resolve));
 const password=randomUUID();
 const runtime=new EmbeddedPostgres({databaseDir:folder,user:'postgres',password,port,persistent:false,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
 const url=`postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
 const admin=new pg.Client({connectionString:url});let repository,started=false;
 try {
  await runtime.initialise();await runtime.start();started=true;await admin.connect();
  await admin.query(`create role anon;create role authenticated;create role service_role bypassrls;
   create schema auth;create schema member_profile;
   create table auth.users(id uuid primary key,deleted_at timestamptz,banned_until timestamptz);
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create table public.account_profiles(user_id uuid primary key,username text unique,email text);
   create table member_profile.state(owner_id uuid primary key,available boolean,profile_revision bigint);
   create table member_profile.overviews(owner_id uuid primary key,dto jsonb);
   create table member_profile.blocks(owner_id uuid,target_id uuid);
   create table member_profile.relationships(low_id uuid,high_id uuid,status text,requester_id uuid,revision bigint default 0);
   create table member_profile.groups(id uuid primary key,owner_id uuid,name text);
   create table member_profile.group_members(owner_id uuid,group_id uuid,friend_id uuid);
   create function member_profile.verify_member() returns void language plpgsql as $$begin if not exists(select 1 from public.account_profiles where user_id=auth.uid()) then raise exception 'FORBIDDEN'; end if;end $$;
   grant usage on schema public,auth,member_profile to service_role;
   grant all on all tables in schema public,auth,member_profile to service_role;`);
  const migration=await fs.readFile('supabase/migrations/20261014032728_member_profile_p2.sql','utf8');
  const projection=migration.slice(migration.indexOf('create function public.get_member_overview(')).split('end $$;')[0]+'end $$;';
  await admin.query(projection);
  const owner=randomUUID();
  async function member(name,{available=true,revision=1,deleted=false,banned=false,avatarURL=null}={}){
   const id=name==='demo_owner'?owner:randomUUID();
   await admin.query('insert into public.account_profiles values($1,$2,$3)',[id,name,'PRIVATE@example.invalid']);
   await admin.query("insert into auth.users values($1,$2,$3)",[id,deleted?new Date():null,banned?new Date(Date.now()+86400000):null]);
   await admin.query('insert into member_profile.state values($1,$2,$3)',[id,available,revision]);
   await admin.query('insert into member_profile.overviews values($1,$2)',[id,JSON.stringify({username:name,displayName:'Public name',bio:'Not needed in search',...(avatarURL?{avatarURL}:{})})]);
   return id;
  }
  await member('demo_owner');
  for(let i=0;i<9;i++)await member('demo_'+String(i).padStart(2,'0'));
  await member('demo_hidden',{available:false});await member('demo_unsaved',{revision:0});await member('demo_deleted',{deleted:true});await member('demo_banned',{banned:true});
  const blocked=await member('demo_blocked'),blocker=await member('demo_blocker');
  await admin.query('insert into member_profile.blocks values($1,$2),($3,$1)',[owner,blocked,blocker]);
  const friendLow=await member('demo_friend_low',{avatarURL:'/api/profile-media/10000000-0000-4000-8000-000000000001'}),friendHigh=await member('demo_friend_high'),pending=await member('pending_user',{avatarURL:'/api/profile-media/20000000-0000-4000-8000-000000000002'});
  await admin.query("insert into member_profile.relationships(low_id,high_id,status) values($1,$2,'accepted'),($3,$1,'accepted'),($1,$4,'pending')",[owner,friendLow,friendHigh,pending]);
  await member('demox_public');
  await admin.query(await fs.readFile('supabase/migrations/20261016165021_member_profile_presence.sql','utf8'));
  repository=new Repository(url);
  const first=await searchMembers(repository,owner,'demo_',0),second=await searchMembers(repository,owner,'demo_',1);
  assert.equal(first.users.length,6);assert.equal(first.hasMore,true);assert.equal(second.users.length,3);assert.equal(second.hasMore,false);
  assert.deepEqual([...first.users,...second.users].map(user=>user.username),Array.from({length:9},(_,i)=>'demo_'+String(i).padStart(2,'0')));
  for(const user of [...first.users,...second.users]){assert.deepEqual(Object.keys(user),['username','avatarURL']);assert.match(user.avatarURL,/^\/assets\/accounts\/block-avatars\/[a-z_]+\.png$/);}
  const contacts=await repository.friends(owner);
  assert.equal(contacts.friends.find(friend=>friend.username==='demo_friend_low').avatarURL,'/api/profile-media/10000000-0000-4000-8000-000000000001');
  assert.equal(contacts.blocks.find(block=>block.username==='demo_blocked').avatarURL,defaultProfileAvatar(blocked));
  assert.deepEqual(await searchMembers(repository,owner,'no_match',0),{users:[],hasMore:false});
  assert.deepEqual(await searchMembers(repository,owner,'pending',0),{users:[{username:'pending_user',avatarURL:'/api/profile-media/20000000-0000-4000-8000-000000000002'}],hasMore:false});
  await assert.rejects(()=>searchMembers(repository,randomUUID(),'demo',0));
  const config={enabled:true,authURL:'http://127.0.0.1:1',anonKey:'isolated',origin:'http://localhost:3001'};
  const api=new ProfileApi(repository,{},config);
  const request=(body,origin=config.origin)=>new Request(config.origin+'/api/member-profile/member-search',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await api.handle(request({query:'demo'}),'member-search')).status,401);
  api.subject=async()=>owner;
  assert.equal((await api.handle(request({query:'demo'},'https://foreign.invalid'),'member-search')).status,403);
  assert.equal((await api.handle(request({query:'d%'}),'member-search')).status,400);
  await admin.query('insert into member_profile.presence(owner_id,last_seen) values($1,now()),($2,now()-interval \'2 minutes\')',[friendLow,friendHigh]);
  const heartbeat=new Request(config.origin+'/api/member-profile/presence',{method:'POST',headers:{Origin:config.origin,'Content-Type':'application/json'},body:JSON.stringify({active:true})});
  const presenceResponse=await api.handle(heartbeat,'presence');
  assert.equal(presenceResponse.status,200);
  assert.deepEqual((await presenceResponse.json()).statuses,{demo_friend_low:'Online',demo_friend_high:'Offline'});
  assert.equal((await admin.query('select count(*) from member_profile.presence where owner_id=$1',[owner])).rows[0].count,'1');
  let admitted=0;repository.admit=async()=>{admitted++;};
  const response=await api.handle(request({query:'demo_',page:0}),'member-search');
  assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.deepEqual(await response.json(),first);assert.equal(admitted,1);
  repository.admit=async()=>{throw Object.assign(new Error('RATE_LIMITED'),{code:'RATE_LIMITED'});};
  assert.equal((await api.handle(request({query:'demo_'}),'member-search')).status,429);
 } finally {
  await repository?.close();await admin.end().catch(()=>{});if(started)await runtime.stop();
 }
});



