import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import {randomUUID} from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import {ArticleRepository} from '../src/lib/admin/article-repository.mjs';
import {newEditorArticle} from '../src/lib/admin/article-editor-model.ts';

test('article DB enforces editor roles, isolated drafts, immutable publication URLs and optimistic revisions',async()=>{
  const folder=await fs.mkdtemp(path.resolve('output/qa/article-db-'));
  const server=net.createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;await new Promise(resolve=>server.close(resolve));
  const password=randomUUID(),runtime=new EmbeddedPostgres({databaseDir:folder,user:'postgres',password,port,persistent:false,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}}),url=`postgresql://postgres:${password}@127.0.0.1:${port}/postgres`,db=new pg.Client({connectionString:url});let started=false,repo;
  const owner=randomUUID(),editor=randomUUID(),wrong=randomUUID();
  try{
    await runtime.initialise();await runtime.start();started=true;await db.connect();
    await db.query('create role anon;create role authenticated;create role esports_studio_adapter;create schema esports_studio;create table esports_studio.members(user_id uuid primary key,role text);grant usage on schema esports_studio to esports_studio_adapter;grant select,update on esports_studio.members to esports_studio_adapter;create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);');
    await db.query(await fs.readFile('supabase/migrations/20261029160000_article_room.sql','utf8'));
    await db.query('insert into esports_studio.members values($1,$2),($3,$4),($5,$6)',[owner,'owner',editor,'article_editor',wrong,'game_editor']);
    repo=new ArticleRepository(url);
    const article={...newEditorArticle('news'),topic:'games',author:'Test',title:'Public version',summary:'Summary',publishedAt:'2026-10-01T10:00',coverageDate:'2026-10-01',banner:{src:'/images/test.webp',alt:'Test image',caption:'',credit:''},sections:[{id:'section',title:'Section',text:'Body',image:null,placement:'above',children:[]}],sources:[{id:'source-1',title:'Test source',url:'https://example.com/source',publisher:'Example'}],relatedIds:['N-GAME-MW4-LAUNCH-20261022']};
    await assert.rejects(repo.write(wrong,{action:'article',article,revision:0}),/FORBIDDEN/);
    await repo.write(editor,{action:'publish',article,path:'/news/games/db-test',revision:0});
    await repo.write(owner,{action:'article',article:{...article,title:'Private version'},revision:1});
    const snapshot=await repo.read();assert.equal(snapshot.articles[0].title,'Private version');assert.equal(snapshot.published[0].article.title,'Public version');
    await assert.rejects(repo.write(editor,{action:'article',article,revision:1}),/REVISION_CONFLICT/);
    await assert.rejects(repo.write(owner,{action:'publish',article,path:'/news/games/new-url',revision:2}),/PATH_CONFLICT/);
    await db.query('begin;set local role esports_studio_adapter');assert.equal((await db.query('update article_room.settings set revision=99 where id=1')).rowCount,0);await assert.rejects(db.query("insert into article_room.audit(revision,action) values(99,'forged')"),/row-level security|permission/i);await db.query('rollback');
    await db.query('begin;set local role anon');await assert.rejects(db.query('select * from article_room.articles'),/permission denied/);await db.query('rollback');
    assert.equal((await repo.read()).revision,2);assert.equal(Number((await db.query('select count(*) from article_room.audit')).rows[0].count),2);
  }finally{await repo?.close();await db.end().catch(()=>{});if(started)await runtime.stop();await fs.rm(folder,{recursive:true,force:true});}
});
