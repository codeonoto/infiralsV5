// Run: node --conditions=react-server --test tests/profile-public-search.test.mjs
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
import {publicSearchInput,profileMatchScore,spellingDistance,searchPublicProfiles,admitPublicSearch} from '../src/lib/member-profile/public-search.mjs';

test('public search handles literal input, names, accents and common spelling errors',()=>{
  assert.equal(publicSearchInput(' @SBlock '),'SBlock');
  for(const bad of [null,{},'x'.repeat(65),'bad\u0000name'])assert.throws(()=>publicSearchInput(bad));
  const user={username:'sblock',displayName:'SBlock Gamer'};
  for(const q of ['sblok','sblokc','sblcok','block','Gamer'])assert.ok(profileMatchScore(user,q)>0,q);
  assert.ok(profileMatchScore(user,'sblock')>profileMatchScore(user,'sblok'));
  assert.equal(profileMatchScore(user,'xyzxyz'),0);
  assert.equal(spellingDistance('sblock','sblokc'),1);
  assert.ok(profileMatchScore({username:'jose',displayName:'José Silva'},'jose')>0);
});

test('public search request buckets expire and remain bounded',()=>{
  const request=new Request('http://localhost',{headers:{'x-forwarded-for':'192.0.2.34'}});
  for(let i=0;i<40;i++)admitPublicSearch(request,1000);
  assert.throws(()=>admitPublicSearch(request,1000),{code:'RATE_LIMITED'});
  assert.doesNotThrow(()=>admitPublicSearch(request,61001));
});

test('guest and signed-in searches use real visibility checks and return only five public identity summaries',async()=>{
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-public-search-'));
  const listener=net.createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
  const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
  const password=randomUUID();
  const runtime=new EmbeddedPostgres({databaseDir:folder,user:'postgres',password,port,persistent:false,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
  const url=`postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
  const admin=new pg.Client({connectionString:url});let repository,started=false;
  try{
    await runtime.initialise();await runtime.start();started=true;await admin.connect();
    await admin.query(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create schema member_profile;
      create table auth.users(id uuid primary key,deleted_at timestamptz,banned_until timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create table public.account_profiles(user_id uuid primary key,username text unique,email text);
      create table member_profile.state(owner_id uuid primary key,available boolean,profile_revision bigint);
      create table member_profile.overviews(owner_id uuid primary key,dto jsonb);
      create table member_profile.blocks(owner_id uuid,target_id uuid);
      create table member_profile.xp_events(owner_id uuid,xp int);
      create table member_profile.search_meter(id int);
      grant usage on schema public,auth,member_profile to service_role;
      grant all on all tables in schema public,member_profile to service_role;`);
    const migration=await fs.readFile('supabase/migrations/20261014032728_member_profile_p2.sql','utf8');
    await admin.query((migration.slice(migration.indexOf('create function public.get_member_overview(')).split('end $$;')[0]+'end $$;').replaceAll('get_member_overview.username','$1'));
    // Model the deployed metered wrapper, and verify LIMIT stops calling it.
    await admin.query(`alter function public.get_member_overview(text) rename to overview_search_test;
      create function public.get_member_overview(username text) returns jsonb language plpgsql as $$begin
        insert into member_profile.search_meter values(1);return public.overview_search_test(username);end $$;`);
    async function member(username,displayName,{available=true,revision=1,deleted=false,banned=false}={}){
      const id=randomUUID();
      await admin.query('insert into public.account_profiles values($1,$2,$3)',[id,username,'PRIVATE@example.invalid']);
      await admin.query('insert into auth.users values($1,$2,$3)',[id,deleted?new Date():null,banned?new Date(Date.now()+86400000):null]);
      await admin.query('insert into member_profile.state values($1,$2,$3)',[id,available,revision]);
      await admin.query('insert into member_profile.overviews values($1,$2)',[id,JSON.stringify({username,displayName,bio:'Not part of search',dob:'PRIVATE',connections:[],avatarURL:'/assets/accounts/block-avatars/grass.png'})]);
      return id;
    }
    const viewer=await member('viewer','Viewer');
    await member('sblock','SBlock Gamer');await member('onototesting','Deepanshu Sahu');
    await member('sblock_hidden','SBlock Hidden',{available:false});await member('sblock_draft','SBlock Draft',{revision:0});
    await member('sblock_deleted','SBlock Deleted',{deleted:true});await member('sblock_banned','SBlock Banned',{banned:true});
    const blocked=await member('sblock_blocked','SBlock Blocked'),blocker=await member('sblock_blocker','SBlock Blocker');
    await admin.query('insert into member_profile.blocks values($1,$2),($3,$1)',[viewer,blocked,blocker]);
    for(let i=0;i<7;i++){
      const id=await member('zz_public_'+i,'Public '+i);
      await admin.query('insert into member_profile.xp_events values($1,$2)',[id,(i+1)*1000]);
    }
    // Highest-level members sort first even when their usernames sort last.
    const levelLeader=await member('zzz_level_leader','Highest level');
    await admin.query('insert into member_profile.xp_events values($1,12000)',[levelLeader]);
    repository=new Repository(url);
    const first=await searchPublicProfiles(repository,null,'');
    assert.equal(first.users.length,5);
    assert.deepEqual(first.users.map(user=>user.username),['zzz_level_leader','zz_public_6','zz_public_5','zz_public_4','zz_public_3']);
    assert.ok((await admin.query('select count(*)::int n from member_profile.search_meter')).rows[0].n<=20);
    for(const u of first.users)assert.deepEqual(Object.keys(u),['username','displayName','avatarURL']);
    for(const q of ['sblok','sblokc','sblcok'])assert.equal((await searchPublicProfiles(repository,null,q)).users[0]?.username,'sblock',q);
    assert.equal((await searchPublicProfiles(repository,null,'Deepanshu')).users[0].username,'onototesting');
    const signed=await searchPublicProfiles(repository,viewer,'sblock');
    assert.deepEqual(signed.users.map(u=>u.username),['sblock']);
    const guest=await searchPublicProfiles(repository,null,'sblock');
    assert.ok(guest.users.some(u=>u.username==='sblock_blocked'));
    assert.ok(!JSON.stringify(guest).includes('PRIVATE'));
    assert.deepEqual(await searchPublicProfiles(repository,null,"%_' OR 1=1 --"),{users:[]});
    assert.deepEqual(await searchPublicProfiles(repository,null,'nobodyhere'),{users:[]});
    assert.deepEqual(await searchPublicProfiles(repository,null,'___'),{users:[]});
    // Five visible candidates incur exactly five public projection checks.
    await admin.query('truncate member_profile.search_meter');
    assert.equal((await searchPublicProfiles(repository,null,'zz_public')).users.length,5);
    assert.equal((await admin.query('select count(*)::int n from member_profile.search_meter')).rows[0].n,5);
    const api=new ProfileApi(repository,{}, {enabled:true,authURL:'http://localhost',anonKey:'test',origin:'http://localhost:3001'});
    const request=q=>new Request('http://localhost:3001/api/member-profile/public-search'+q,{headers:{'x-forwarded-for':'192.0.2.78'}});
    const response=await api.handle(request('?q=sblok'),'public-search');
    assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.equal((await response.json()).users[0].username,'sblock');
    for(const q of ['?q='+('x'.repeat(65)),'?q=ok&q=no','?page=3'])assert.equal((await api.handle(request(q),'public-search')).status,400);
    assert.notEqual((await api.handle(new Request('http://localhost:3001/api/member-profile/public-search',{method:'POST',headers:{Origin:'http://localhost:3001'}}),'public-search')).status,200);
  }finally{await repository?.close();await admin.end().catch(()=>{});if(started)await runtime.stop();}
});
