// Real disposable loopback PostgreSQL. Never reads workspace credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {randomUUID} from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import {defaultProfileAppearance} from '../src/lib/member-profile/appearance.mjs';

test('signup starts cream, retries preserve it, and saved custom appearances survive',async()=>{
  const listener=net.createServer();
  await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
  const port=listener.address().port;
  await new Promise(resolve=>listener.close(resolve));
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-cream-'));
  const password=randomUUID();
  const runtime=new EmbeddedPostgres({databaseDir:folder,user:'postgres',password,port,persistent:false,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
  let db;
  try {
    await runtime.initialise();await runtime.start();
    db=new pg.Client({host:'127.0.0.1',port,user:'postgres',password,database:'postgres'});await db.connect();
    await db.query(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create schema storage;
      create table auth.users(id uuid primary key,email text,deleted_at timestamptz,banned_until timestamptz);
      create table auth.identities(user_id uuid,provider text,identity_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated,service_role;
      grant execute on function auth.uid() to anon,authenticated,service_role;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
      alter table storage.buckets enable row level security;alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated,service_role;
      grant all on all tables in schema storage to anon,authenticated,service_role;`);
    const migrate=async name=>db.query(await fs.readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));
    for(const name of ['202610110001_account_profiles.sql','20261014032728_member_profile_p2.sql','20261016190000_account_onboarding_birthdate.sql','20261017200000_member_profile_onboarding_overview.sql','20261017201000_member_profile_initial_visibility.sql'])await migrate(name);
    const create=async username=>{
      const id=randomUUID();await db.query('insert into auth.users(id,email) values($1,$2)',[id,username+'@example.invalid']);
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
      await db.query("select public.complete_account_profile($1,false,true,'2000-02-29'::date)",[username]);return id;
    };
    const appearance=async id=>(await db.query('select data from member_profile.content where owner_id=$1',[id])).rows[0].data.appearance;
    const old=await create('cream_existing');
    const before=await appearance(old);
    const migration='20261017202000_member_profile_cream_default.sql';
    await migrate(migration);
    assert.deepEqual(await appearance(old),before,'migration preserves existing saved choices');
    const id=await create('cream_new');
    assert.deepEqual(await appearance(id),defaultProfileAppearance);
    await db.query("select public.complete_account_profile('cream_new',false,true,'1999-01-01'::date)");
    assert.deepEqual(await appearance(id),defaultProfileAppearance);
    const custom={mode:'dark',start:'#123456',end:'#654321'};
    await db.query("update member_profile.content set data=jsonb_set(data,'{appearance}',$2::jsonb) where owner_id=$1",[id,JSON.stringify(custom)]);
    // Re-running signup initialization must not reset a user's chosen palette.
    await db.query('update public.account_profiles set date_of_birth=date_of_birth where user_id=$1',[id]);
    assert.deepEqual(await appearance(id),custom);
    assert.deepEqual((await db.query('select dto from member_profile.overviews where owner_id=$1',[id])).rows[0].dto.appearance,custom);
    await migrate(migration);
    assert.deepEqual(await appearance(id),custom);
    const next=await create('cream_next');
    assert.deepEqual(await appearance(next),defaultProfileAppearance);
    assert.equal((await db.query("select has_function_privilege('anon','member_profile.initialize_account_profile()','execute') allowed")).rows[0].allowed,false);
  }finally{await db?.end();await runtime.stop();}
});
