import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import {randomUUID} from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import {StudioRepository} from '../src/lib/esports/studio-repository.mjs';
import {operationalFindings} from '../src/lib/admin/findings.ts';

test('operational findings prioritize critical alerts and point to the related details',()=>{
  const snapshot={
    services:[{id:'site'}],
    alerts:[{code:'memory',critical:false},{code:'site',critical:true}],
    backupCheck:{issues:[{code:'backup-service/sample',message:'Last backup failed.'}]},
  };
  const rows=operationalFindings(snapshot);
  assert.deepEqual(rows.map(row=>[row.code,row.tab,row.destination]),[
    ['site','server',{service:'site',focus:'logs'}],
    ['memory','alerts',{focus:'resources'}],
    ['backup-service/sample','alerts',{focus:'backups'}],
  ]);
});

test('membership changes record actor and scope atomically, including Creator Room grants',async()=>{
  // Embedded PostgreSQL drops privileges on Windows and needs a writable workspace path.
  const testRoot=process.platform==='win32'?path.resolve('output/qa'):os.tmpdir();
  await fs.mkdir(testRoot,{recursive:true});
  const folder=await fs.mkdtemp(path.join(testRoot,'infirals-admin-access-db-'));
  const server=net.createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  await new Promise(resolve=>server.close(resolve));
  const password=randomUUID();
  const url=`postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
  const runtime=new EmbeddedPostgres({
    databaseDir:folder,user:'postgres',password,port,persistent:true,
    initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],
    onLog:()=>{},onError:()=>{},
  });
  const db=new pg.Client({connectionString:url});
  const [owner,coowner,target,contributor]=Array.from({length:4},()=>randomUUID());
  let repo,started=false;
  try{
    await runtime.initialise();
    await runtime.start();
    started=true;
    await db.connect();
    await db.query(`
      create role anon; create role authenticated; create role esports_studio_adapter;
      create schema esports_studio; create schema auth; create schema storage;
      create table public.account_profiles(user_id uuid, username text);
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
      create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table esports_studio.members(user_id uuid primary key,role text,event_ids text[] not null default '{}',game_ids text[] not null default '{}');
      create table esports_studio.owner_accounts(user_id uuid primary key);
      grant usage on schema esports_studio to esports_studio_adapter;
      grant select on esports_studio.owner_accounts to esports_studio_adapter;
      grant select,insert,update,delete on esports_studio.members to esports_studio_adapter;
    `);
    await db.query("insert into esports_studio.members(user_id,role) values($1,'owner'),($2,'coowner')",[owner,coowner]);
    await db.query('insert into esports_studio.owner_accounts values($1)',[owner]);
    await db.query('insert into auth.users values($1,now())',[contributor]);
    await db.query("insert into public.account_profiles values($1,'test-writer')",[contributor]);
    for(const migration of [
      '20261029160000_article_room.sql','20261101155629_article_contributor_access.sql',
      '20261103130000_article_author_self_edit.sql','20261103160000_article_author_account_controls.sql',
      '20261119043000_studio_member_access_history.sql',
    ])await db.query(await fs.readFile(`supabase/migrations/${migration}`,'utf8'));
    repo=new StudioRepository(url);
    const unassigned={role:'member',gameIds:[],eventIds:[]};
    await assert.rejects(repo.grant(coowner,target,'game_editor',['bgmi'],unassigned),/FORBIDDEN/);
    await repo.grant(owner,target,'game_editor',['bgmi'],unassigned);
    const reviewed={role:'game_editor',gameIds:['bgmi'],eventIds:[]};
    const writes=await Promise.allSettled([
      repo.grant(owner,target,'game_editor',['pubgm'],reviewed),
      repo.grant(owner,target,'revoke',[],reviewed),
    ]);
    assert.equal(writes.filter(result=>result.status==='fulfilled').length,1);
    assert.equal(writes.find(result=>result.status==='rejected').reason.code,'STALE_ACCESS');

    // Creator Room changes the same membership through its own SQL operation.
    await db.query("select article_room.link_author_account($1,$2,null,'grant')",[owner,contributor]);
    const history=await repo.memberAccessHistory(coowner);
    assert.equal(history.length,3);
    assert.equal(history[0].actorId,owner);
    assert.equal(history[0].targetId,contributor);
    assert.equal(history[0].afterRole,'article_editor');
    assert.deepEqual(history[1].beforeGames,['bgmi']);
    assert.equal(history[2].beforeRole,null);
    assert.deepEqual(history[2].afterGames,['bgmi']);
    assert.ok(history.every(row=>row.changedAt instanceof Date));
    assert.deepEqual((await repo.memberAccessHistory(coowner,history[0].id)).map(row=>row.id),history.slice(1).map(row=>row.id));
    await assert.rejects(repo.memberAccessHistory(contributor),/FORBIDDEN/);
    await db.query('begin;set local role esports_studio_adapter');
    await assert.rejects(db.query('delete from esports_studio.member_access_history'),/permission denied/);
    await db.query('rollback;begin;set local role authenticated');
    await assert.rejects(db.query('select * from esports_studio.member_access_history'),/permission denied/);
    await db.query('rollback');
  }finally{
    await repo?.close();
    await db.end().catch(()=>{});
    if(started)await runtime.stop();
    assert.ok(path.resolve(folder).startsWith(path.resolve(testRoot)+path.sep));
    await fs.rm(folder,{recursive:true,force:true,maxRetries:8,retryDelay:150});
  }
});
