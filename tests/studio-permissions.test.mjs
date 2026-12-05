import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {randomUUID} from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import {StudioError,StudioRepository} from '../src/lib/esports/studio-repository.mjs';
import {EventPublicationRepository} from '../src/lib/esports/event-publication-repository.mjs';
import {emptyCompetition} from '../src/lib/esports/automation-model.mjs';
import {canManageEvent,canOpenEsports,canPublishEsports,canEditArticles,canDeleteContent,canManageAccess,mergeScopedDocument,scopedDocument,removedContent} from '../src/lib/esports/studio-permissions.mjs';

test('roles separate owner actions, game scope and article editing',()=>{
  for(const role of ['coowner','admin','game_editor','article_editor',undefined]){
    assert.equal(canDeleteContent(role),false);
    assert.equal(canManageAccess(role),false);
  }
  assert.equal(canDeleteContent('owner'),true);
  assert.equal(canManageEvent({role:'game_editor',game_ids:['bgmi']},'event','bgmi'),true);
  assert.equal(canManageEvent({role:'game_editor',game_ids:['bgmi']},'event','pubgm'),false);
  assert.equal(canManageEvent({role:'article_editor'},'event','bgmi'),false);
  assert.equal(canOpenEsports('article_editor'),false);
  assert.equal(canManageEvent({role:'editor',event_ids:['event']},'event','bgmi'),true);
  assert.equal(canPublishEsports('editor'),false);
  assert.equal(canPublishEsports('game_editor'),true);
  assert.equal(canEditArticles('article_editor'),true);
  assert.equal(canEditArticles('game_editor'),false);
  const member={role:'game_editor',game_ids:['bgmi']};
  const before={version:1,categories:[],posts:[{id:'a',draft:{game:'bgmi'}},{id:'b',draft:{game:'pubgm'}}]};
  const visible=scopedDocument(member,before,'posts');
  assert.deepEqual(visible.posts.map(post=>post.id),['a']);
  assert.deepEqual(mergeScopedDocument(member,before,visible,'posts').posts.map(post=>post.id),['b','a']);
  assert.equal(mergeScopedDocument(member,before,{...visible,posts:[{id:'b',draft:{game:'bgmi'}}]},'posts'),null);
  assert.equal(mergeScopedDocument(member,before,{...visible,posts:[{id:'a',draft:{game:'pubgm'}}]},'posts'),null);
  assert.equal(removedContent(before,{...before,posts:[{...before.posts[0],deleted:true},before.posts[1]]},'posts'),true);
  assert.equal(removedContent(before,{...before,posts:[{...before.posts[0],deleted:'true'},before.posts[1]]},'posts'),true);
});

test('migration and repository enforce protected owners and game boundaries in PostgreSQL',async t=>{
  // Windows PostgreSQL drops privileges; the workspace retains its writable ACL.
  const testRoot=process.platform==='win32'?path.resolve('output/qa'):os.tmpdir();
  await fs.mkdir(testRoot,{recursive:true});
  const folder=await fs.mkdtemp(path.join(testRoot,'infirals-studio-roles-'));
  const server=net.createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;await new Promise(resolve=>server.close(resolve));
  const password=randomUUID();
  const runtime=new EmbeddedPostgres({databaseDir:folder,user:'postgres',password,port,persistent:false,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
  const url=`postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
  const db=new pg.Client({connectionString:url});let repo,started=false;
  const owner=randomUUID(),secondOwner=randomUUID(),coowner=randomUUID(),editor=randomUUID(),article=randomUUID();
  try{
    await runtime.initialise();await runtime.start();started=true;await db.connect();
    await db.query(`create role anon;create role authenticated;create role esports_studio_adapter;
      create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
      create table public.account_profiles(user_id uuid primary key,username text);
      create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create schema esports_studio;
      create table esports_studio.members(user_id uuid primary key,role text check(role in ('owner','editor')),event_ids text[] not null default '{}',created_at timestamptz default now());
      create table esports_studio.events(id text primary key,game text,revision int not null default 1,draft jsonb,published jsonb,published_at timestamptz,updated_at timestamptz default now(),updated_by uuid);
      create table esports_studio.history(event_id text,revision int,actor_id uuid,action text,note text,document jsonb,created_at timestamptz default now());
      create table esports_studio.event_trash(id text,deleted_at timestamptz);
      create table esports_studio.event_purges(id text);
      create table esports_studio.catalog(id text primary key,event jsonb);
      create table esports_studio.newsroom(id text,revision int,document jsonb,updated_at timestamptz,updated_by uuid);
      create table esports_studio.newsroom_history(revision int,document jsonb,actor_id uuid);
      create table esports_studio.rankings(id text,revision int,document jsonb,updated_at timestamptz,updated_by uuid);
      create table esports_studio.rankings_history(revision int,document jsonb,actor_id uuid);`);
    for(const [id,email] of [[owner,'onoto0409@gmail.com'],[secondOwner,'sblockgamer1@gmail.com'],[coowner,'sahupriyanshu368@gmail.com'],[article,'article@example.test']])await db.query('insert into auth.users values($1,$2,now())',[id,email]);
    await db.query("insert into public.account_profiles values($1,'article-editor')",[article]);
    await db.query(await fs.readFile(new URL('../supabase/migrations/20261027090000_studio_access_roles.sql',import.meta.url),'utf8'));
    await db.query('grant usage on schema esports_studio to esports_studio_adapter;grant select,insert,update,delete on all tables in schema esports_studio to esports_studio_adapter;revoke insert,update,delete on esports_studio.owner_accounts from esports_studio_adapter');
    for(const file of ['20261029160000_article_room.sql','20261101155629_article_contributor_access.sql','20261103130000_article_author_self_edit.sql','20261103160000_article_author_account_controls.sql'])await db.query(await fs.readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
    assert.deepEqual((await db.query('select role,count(*)::int n from esports_studio.members group by role order by role')).rows,[{role:'coowner',n:1},{role:'owner',n:2}]);
    repo=new StudioRepository(url);
    await repo.grant(owner,editor,'game_editor',['bgmi']);
    await repo.grant(owner,article,'article_editor');
    await assert.rejects(repo.adminMembers(article),{code:'FORBIDDEN'});
    await assert.rejects(repo.adminMembers(editor),{code:'FORBIDDEN'});
    await assert.rejects(repo.adminMembers(randomUUID()),{code:'FORBIDDEN'});
    await assert.rejects(repo.grant(article,editor,'admin'),{code:'FORBIDDEN'});
    await assert.rejects(repo.grant(owner,secondOwner,'admin'),{code:'PROTECTED_OWNER'});
    await assert.rejects(repo.grant(owner,editor,'owner'),{code:'INVALID_ROLE'});
    await assert.rejects(repo.grant(coowner,editor,'admin'),{code:'FORBIDDEN'});
    await assert.rejects(repo.grant(owner,editor,'game_editor',[]),{code:'INVALID_ROLE'});
    await assert.rejects(db.query('update esports_studio.members set role=$1 where user_id=$2',['admin',owner]),/reserved/);
    await assert.rejects(db.query('delete from esports_studio.members where user_id=$1',[owner]),/cannot be removed/);
    const document=game=>({event:{id:game+'-event',name:game,game},note:''});
    await repo.write(owner,'bgmi-event',0,document('bgmi'),'save');
    await repo.write(coowner,'pubgm-event',0,document('pubgm'),'save');
    assert.deepEqual((await repo.read(editor)).records.map(row=>row.id),['bgmi-event']);
    assert.deepEqual((await repo.versions(editor)).versions.map(row=>row.id),['bgmi-event']);
    assert.equal((await repo.read(coowner)).records.length,2);
    await assert.rejects(repo.read(article),{code:'FORBIDDEN'});
    const editorOverview=await repo.overview(editor);
    assert.equal(editorOverview.counts.total,1);
    assert.deepEqual(editorOverview.recent.map(row=>row.id),['bgmi-event']);
    assert.equal(editorOverview.staff,null);
    assert.equal(JSON.stringify(editorOverview).includes('"draft"'),false);
    assert.equal((await repo.overview(article)).counts.total,0);
    assert.equal((await repo.overview(coowner)).staff,5);
    await assert.rejects(repo.record(editor,'pubgm-event'),{code:'FORBIDDEN'});
    await assert.rejects(repo.revision(editor,'pubgm-event',1),{code:'FORBIDDEN'});
    await assert.rejects(repo.write(editor,'pubgm-new',0,document('pubgm'),'save'),{code:'FORBIDDEN'});
    await repo.write(editor,'bgmi-new',0,document('bgmi'),'save');
    await assert.rejects(repo.trashEvent(coowner,'bgmi-event',1),{code:'FORBIDDEN'});
    await assert.rejects(repo.forceDeleteEvent(coowner,'bgmi-event',1),{code:'FORBIDDEN'});
    const newsroom={version:1,categories:[],posts:[{id:'a',draft:{game:'bgmi',images:[]},published:null},{id:'b',draft:{game:'pubgm',images:[]},published:null}]};
    await db.query("insert into esports_studio.newsroom(id,revision,document) values('main',1,$1)",[JSON.stringify(newsroom)]);
    const scoped=await repo.newsroom(editor);assert.deepEqual(scoped.document.posts.map(post=>post.id),['a']);
    const updated=structuredClone(scoped.document);updated.posts[0].draft.title='Updated';
    const saved=await repo.writeNewsroom(editor,1,updated);assert.deepEqual(saved.document.posts.map(post=>post.id),['a']);
    assert.equal((await repo.newsroom(owner)).document.posts.length,2);
    const deletion=structuredClone((await repo.newsroom(coowner)).document);deletion.posts[0].deleted=true;
    await assert.rejects(repo.writeNewsroom(coowner,2,deletion),{code:'FORBIDDEN'});
    await assert.rejects(repo.newsroom(article),{code:'FORBIDDEN'});
    // Public polling must not download the archive or any unpublished draft.
    await repo.write(owner,'bgmi-event',1,document('bgmi'),'publish');
    await repo.write(owner,'pubgm-event',1,document('pubgm'),'publish');
    await db.query('insert into esports_studio.catalog values($1,$2)',['old-event',JSON.stringify({id:'old-event',archive:'historical archive'})]);
    const bgmi=await repo.publicLiveSnapshot('bgmi');
    assert.deepEqual(bgmi.map(row=>row.id),['bgmi-event']);
    assert.equal(JSON.stringify(bgmi).includes('historical archive'),false);
    assert.equal(JSON.stringify(bgmi).includes('bgmi-new'),false);
    const snapshot=await repo.publicSnapshot();
    assert.equal(snapshot.catalog[0].archive,'historical archive');
    assert.equal(snapshot.published.length,2);
    assert.equal(Object.hasOwn(snapshot.newsroom.posts[0],'draft'),false);
    const listing=await repo.publicSnapshot(true);
    assert.equal(listing.catalog[0].id,'old-event');
    assert.equal(JSON.stringify(listing).includes('historical archive'),false);
    assert.equal((await repo.publicEvent('old-event')).catalog.archive,'historical archive');
    assert.equal((await repo.publicEvent('bgmi-new')).published,null);
    assert.equal((await repo.publicEvent('pubgm-event')).published.id,'pubgm-event');
    const snapshots=globalThis[Symbol.for('infirals.esports-studio.public-cache.v1')];
    snapshots.get(repo.key).expires=0;
    assert.equal(await repo.publicSnapshot(),snapshot);
    await repo.write(owner,'bgmi-event',2,{...document('bgmi'),note:'Published change'},'publish');
    assert.equal((await repo.publicLiveSnapshot('bgmi'))[0].published.note,'Published change');
    await assert.rejects(repo.publicLiveSnapshot('unassigned-game'),{code:'INVALID'});

    await t.test('shared Trash protects both revisions and restore retains unpublished edits',async()=>{
      for(const file of ['20261202180000_esports_event_publications.sql','20261203113000_esports_revision_history.sql']) {
        await db.query(await fs.readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
      }
      const shared=new EventPublicationRepository(repo.pool);
      const id='shared-event',canonicalPath='/esports/bgmi/events/'+id,alias='/esports/bgmi/ongoing/'+id;
      const publicDocument={id,game:'bgmi',version:1,name:'Shared event',sources:[],brMatches:[{id:'match-1'}]};
      const draft={...publicDocument,name:'Private edits',statistics:[{matches:1,eliminations:4}]};
      const ownerAccess=actor=>async client=>{
        const member=await repo.access(client,actor,{lockMembership:true});
        if(member.role!=='owner')throw new StudioError('FORBIDDEN');
      };
      await shared.importPublication({document:publicDocument,canonicalPath,aliases:[alias],initialDraft:draft,publishedAt:'2026-12-01T00:00:00Z'});
      const remove={id,actor:owner,expectedRevision:2,expectedPublishedRevision:1,restore:false,authorize:ownerAccess(owner)};
      await assert.rejects(shared.trashEvent({...remove,actor:coowner,authorize:ownerAccess(coowner)}),{code:'FORBIDDEN'});
      await assert.rejects(shared.trashEvent({...remove,expectedPublishedRevision:2}),/REVISION_CONFLICT/);
      const trashed=await shared.trashEvent(remove);
      assert.equal(trashed.revision,3);
      assert.equal(await shared.editorDetail(id),null);
      assert.deepEqual(await shared.resolvePublishedPath(canonicalPath),{hidden:true});
      assert.deepEqual(await shared.resolvePublishedPath(alias),{hidden:true});
      await db.query("insert into esports_studio.event_trash values ('bgmi-new',now())");
      const deleted=await repo.deletedEvents(owner,true);
      assert.equal(deleted.find(row=>row.id===id)?.shared,true);
      assert.equal(deleted.find(row=>row.id==='bgmi-new')?.shared,false);
      await assert.rejects(repo.deletedEvents(coowner,true),{code:'FORBIDDEN'});

      const restore={...remove,restore:true};
      await assert.rejects(shared.trashEvent(restore),/REVISION_CONFLICT/);
      const restored=await shared.trashEvent({...restore,expectedRevision:trashed.revision});
      assert.equal(restored.revision,4);
      const detail=await shared.editorDetail(id);
      assert.equal(detail.record.published,false);
      assert.deepEqual(detail.record.draft,draft);
      assert.deepEqual(detail.history.slice(0,2).map(row=>row.action),['Restored from Deleted events','Moved to Deleted events']);
      assert.deepEqual(await shared.resolvePublishedPath(alias),{hidden:true});
      assert.equal((await repo.deletedEvents(owner,true)).some(row=>row.id===id),false);
      await shared.publish({id,expectedRevision:restored.revision,actor:owner});
      assert.deepEqual((await shared.resolvePublishedPath(canonicalPath)).document,draft);
      assert.deepEqual(await shared.resolvePublishedPath(alias),{redirectTo:canonicalPath});
    });

    await t.test('Points Table colors follow the published revision and reject invalid values',async()=>{
      const shared = new EventPublicationRepository(repo.pool);
      const event = emptyCompetition('bgmi','Outcome color fixture','2026-12-02','2026-12-05');
      const canonicalPath = `/esports/bgmi/events/${event.id}`;
      const source = 'https://kraftonindiaesports.com/';
      event.status = 'ongoing';
      event.sources = [{url:source,label:'Tournament announcement',checkedAt:'2026-12-02T09:00:00Z'}];
      event.evidence = [{field:'Event',quote:'Tournament announcement',sourceUrl:source}];
      event.teams = [{id:'a',name:'Team A',roster:[]},{id:'b',name:'Team B',roster:[]}];
      event.stages = [
        {id:'group',name:'Group',format:'Battle royale',rules:[],eliminatedTeamIds:['b'],advancement:[
          {targetStageId:'finals',label:'Top team advances',places:1,teamIds:['a']},
        ]},
        {id:'finals',name:'Grand Finals',format:'Battle royale',rules:[]},
      ];
      const authorize = async client => {
        const member = await repo.access(client,owner,{lockMembership:true});
        assert.equal(member.role,'owner');
      };
      await shared.create({document:event,canonicalPath,aliases:[],actor:owner,authorize});
      const mutation = {id:event.id,game:event.game,actor:owner,authorize};
      const initial = await shared.edit({...mutation,expectedRevision:1,action:'publish',document:event});
      const update = structuredClone(event);
      update.showTeamFlags = true;
      update.teams[0].countryCode = 'IN';
      update.stages[0].standingsDisplay = {mode:'divisions',divisions:[{fromRank:1,toRank:1,label:'Grand Finals'}]};
      update.stages[0].advancement[0].standingsBadgeColor = '#675CB5';
      update.stages[0].eliminatedBadgeColor = 'orange';
      const save = {...mutation,expectedRevision:initial.record.revision,action:'save',document:update};
      await assert.rejects(shared.edit(save),/valid color for each Points Table badge/);
      update.stages[0].eliminatedBadgeColor = '#A54053';
      const saved = await shared.edit(save);
      assert.deepEqual(saved.record.draft.stages,update.stages);
      assert.equal(saved.record.draft.showTeamFlags,true);
      assert.deepEqual((await shared.resolvePublishedPath(canonicalPath)).document.stages,event.stages);
      await shared.edit({...mutation,expectedRevision:saved.record.revision,action:'publish',document:saved.record.draft});
      const published = (await shared.resolvePublishedPath(canonicalPath)).document;
      assert.deepEqual(published.stages,update.stages);
      assert.equal(published.showTeamFlags,true);
      assert.equal(published.teams[0].countryCode,'IN');
    });
  }finally{
    await repo?.close();await db.end().catch(()=>{});if(started)await runtime.stop();
    assert.ok(path.resolve(folder).startsWith(path.resolve(testRoot)+path.sep));
    await fs.rm(folder,{recursive:true,force:true});
  }
});
