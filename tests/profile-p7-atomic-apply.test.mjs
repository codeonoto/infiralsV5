// Real loopback PostgreSQL; simulated auth/storage schema, no hosted secrets/data.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import {profileApplyPackage} from '../scripts/profile-p7-apply-package.mjs';
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-p7-atomic-'));
const password=randomUUID();
const runtime=new EmbeddedPostgres({databaseDir:dir,user:'postgres',password,port:55448,persistent:true,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
let db,started=false,failed=false;
try {
  await runtime.initialise();await runtime.start();started=true;
  db=new pg.Client({host:'127.0.0.1',port:55448,user:'postgres',password,database:'postgres'});await db.connect();
  await db.query(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create schema storage;
    create table auth.users(id uuid primary key,email text,deleted_at timestamptz,banned_until timestamptz);
    create table auth.identities(user_id uuid,provider text,identity_data jsonb);
    create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
    alter table storage.buckets enable row level security;alter table storage.objects enable row level security;`);
  await db.query(await fs.readFile('supabase/migrations/202610110001_account_profiles.sql','utf8'));
  const before=(await db.query('select count(*)::int n from public.account_profiles')).rows[0].n;
  const bundle=await profileApplyPackage();
  // Force a failure after all artifact bodies, before commit: no intermediate schema survives.
  await assert.rejects(db.query(bundle.sql.replace(/COMMIT;\s*$/i,"select 1/0; COMMIT;")));
  await db.query('rollback');
  assert.equal((await db.query("select to_regnamespace('member_profile') is null absent")).rows[0].absent,true);
  assert.equal((await db.query('select count(*)::int n from public.account_profiles')).rows[0].n,before);
  await db.query(bundle.sql);
  const hold=(await db.query('select enabled,maintenance_enabled from member_profile.release_settings')).rows[0];assert.deepEqual(hold,{enabled:false,maintenance_enabled:false});
  assert.equal((await db.query('select count(*)::int n from member_profile.region_catalog')).rows[0].n,35649);
  assert.equal((await db.query("set role anon;select public.get_member_overview('synthetic') result;reset role;")).at(1).rows[0].result,null);
  await fs.writeFile('docs/accounts/profile/evidence/p7-atomic-apply-local-20261014.json',JSON.stringify({date:'2026-10-14',status:'PASS',scope:'Real fresh loopback PostgreSQL 55448 with simulated auth/storage schema; no hosted apply',bundleSha256:bundle.sha256,artifacts:bundle.artifacts,forcedFailureRollsBackAllArtifacts:true,onboardingPreserved:true,releaseHold:hold,publicProjectionWhileHeld:null,regionLabels:35649,runtimeDirectory:dir},null,2)+'\n');
  console.log('PASS atomic bundle rollback, held successful apply and public denial');
} catch(error) {failed=true;console.error(error.message);}
finally {await db?.end().catch(()=>{});if(started)await runtime.stop();}
if(failed)process.exit(1);
