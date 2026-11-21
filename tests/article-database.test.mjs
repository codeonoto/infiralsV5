import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import sharp from 'sharp';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {contributorProvisionSql} from '../scripts/articles/contributor-provision-plan.mjs';
import {editorialLoader} from '../scripts/content-c3-review.mjs';
import {ArticleRepository} from '../src/lib/admin/article-repository.mjs';
import {newEditorArticle,seedAuthor} from '../src/lib/admin/article-editor-model.ts';
import {StudioRepository} from '../src/lib/esports/studio-repository.mjs';

async function verifyMcpRoute(url,editor,wrong,articleId){
  const uploads=[];
  const auth=createServer((req,res)=>{
    if(req.method==='POST'&&/^\/storage\/v1\/object\/article-media\/[a-f0-9]{64}\.webp$/.test(req.url)){
      const chunks=[];
      req.on('data',chunk=>chunks.push(chunk));
      req.on('end',()=>{
        uploads.push(Buffer.concat(chunks));
        res.writeHead(200,{'Content-Type':'application/json'});
        res.end(JSON.stringify({Key:req.url.split('/').slice(-2).join('/')}));
      });
      return;
    }
    const actor={'Bearer fixture-editor-token':editor,'Bearer fixture-wrong-role-token':wrong}[req.headers.authorization];
    res.writeHead(actor&&req.url==='/auth/v1/user'?200:401,{'Content-Type':'application/json'});
    res.end(JSON.stringify(actor?{id:actor}:{message:'Invalid token'}));
  });
  await new Promise(resolve=>auth.listen(0,'127.0.0.1',resolve));
  const env={ARTICLE_MCP_ENABLED:'true',ARTICLE_DATABASE_URL:url,ESPORTS_STUDIO_ENABLED:'true',
    ESPORTS_STUDIO_DATABASE_URL:url,NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:'+auth.address().port,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'fixture-key',SUPABASE_SECRET_KEY:'fixture-storage-key'};
  const original=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]));
  const studio=new StudioRepository(url);
  Object.assign(process.env,env);
  const endpoint=new URL('http://localhost/api/mcp/articles');
  const client=new Client({name:'article-route-qa',version:'1.0.0'});
  try{
    const {POST}=editorialLoader()('@/app/api/mcp/articles/route');
    for(const [token,status] of [[null,401],['invalid-token',401],['fixture-wrong-role-token',403]]){
      const headers={'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})};
      assert.equal((await POST(new Request(endpoint,{method:'POST',headers,body:'{}'}))).status,status);
    }
    await client.connect(new StreamableHTTPClientTransport(endpoint,{
      requestInit:{headers:{Authorization:'Bearer fixture-editor-token'}},
      fetch:async (target,init)=>init.method==='POST'?POST(new Request(target,init)):new Response(null,{status:405}),
    }));
    const response=await client.callTool({name:'list_article_drafts',arguments:{}});
    assert.deepEqual(response.structuredContent.drafts.map(row=>row.id),[articleId]);
    const base64=(await sharp({create:{width:2,height:2,channels:3,background:'#a32222'}}).png().toBuffer()).toString('base64');
    const updated=await client.callTool({name:'set_article_image',arguments:{
      id:articleId,revision:response.structuredContent.revision,alt:'Fixture cover',
      image:{type:'upload',name:'cover.png',base64},
    }});
    assert.equal(updated.isError,undefined);
    assert.equal(uploads.length,1);
    assert.equal((await sharp(uploads[0]).metadata()).format,'webp');
    const draft=(await client.callTool({name:'read_article_draft',arguments:{id:articleId}})).structuredContent.draft;
    assert.match(draft.banner.src,/^\/article-media\/[a-f0-9]{64}\.webp$/);
    assert.equal(draft.banner.alt,'Fixture cover');
    return updated.structuredContent.revision;
  }finally{
    await client.close();
    await studio.close();
    for(const [key,value] of Object.entries(original))if(value===undefined)delete process.env[key];else process.env[key]=value;
    await new Promise(resolve=>auth.close(resolve));
  }
}

test('database enforces own drafts, fixed authors, publication separation and direct SQL guards',async()=>{
  const output=path.resolve('output/qa');
  await fs.mkdir(output,{recursive:true});
  const folder=await fs.mkdtemp(path.join(output,'article-db-'));
  const server=net.createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;await new Promise(resolve=>server.close(resolve));
  const password=randomUUID(),runtime=new EmbeddedPostgres({databaseDir:folder,user:'postgres',password,port,persistent:false,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}}),url='postgresql://postgres:'+password+'@127.0.0.1:'+port+'/postgres',db=new pg.Client({connectionString:url});let started=false,repo;
  const owner=randomUUID(),editor=randomUUID(),other=randomUUID(),wrong=randomUUID();
  try{
    await runtime.initialise();await runtime.start();started=true;await db.connect();
    await db.query("create role anon;create role authenticated;create role esports_studio_adapter;create table public.account_profiles(user_id uuid,username text);create schema auth;create table auth.users(id uuid primary key);create schema esports_studio;create table esports_studio.members(user_id uuid primary key,role text,event_ids text[] default '{}',game_ids text[] default '{}');grant usage on schema esports_studio to esports_studio_adapter;grant select,update on esports_studio.members to esports_studio_adapter;create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);");
    await db.query(await fs.readFile('supabase/migrations/20261029160000_article_room.sql','utf8'));
    await db.query(await fs.readFile('supabase/migrations/20261101155629_article_contributor_access.sql','utf8'));
    await db.query(await fs.readFile('supabase/migrations/20261103130000_article_author_self_edit.sql','utf8'));
    await db.query('insert into auth.users values($1),($2),($3),($4)',[owner,editor,other,wrong]);
    await db.query('insert into esports_studio.members values($1,$2),($3,$4),($5,$6),($7,$8)',[owner,'owner',editor,'article_editor',other,'article_editor',wrong,'game_editor']);
    repo=new ArticleRepository(url);let revision=0;
    async function write(actor,command){const result=await repo.write(actor,{revision,...command});revision=result.revision;return result;}
    const authors=[seedAuthor('Piyush Raj (Darky)'),seedAuthor('Rupesh Ankushwad (Rupesh Plays)')];
    for(const author of authors)await write(owner,{action:'author',author});
    await db.query('insert into article_room.author_accounts values($1,$2,$3),($4,$5,$6)',[authors[0].id,editor,'darkyyy',authors[1].id,other,'rupesh_plays']);
    const article={...newEditorArticle('news'),topic:'games',author:'Piyush Raj (Darky)',title:'Public version',summary:'Summary',publishedAt:'2026-10-01T10:00',coverageDate:'2026-10-01',banner:{src:'/images/test.webp',alt:'Test image',caption:'',credit:''},sections:[{id:'section',title:'Section',text:'Body',image:null,placement:'above',children:[]}],sources:[{id:'source-1',title:'Test source',url:'https://example.com/source',publisher:'Example'}],relatedIds:['N-GAME-MW4-LAUNCH-20261022']};
    await assert.rejects(write(wrong,{action:'article',article}),/FORBIDDEN/);
    await assert.rejects(write(editor,{action:'publish',article,path:'/news/games/db-test'}),/FORBIDDEN/);
    await write(editor,{action:'article',article});
    assert.equal((await repo.readFor(editor)).owners[article.id],editor);
    const second={...article,id:'local:'+randomUUID(),author:'Rupesh Ankushwad (Rupesh Plays)'};
    await write(other,{action:'article',article:second});
    assert.deepEqual((await repo.readFor(editor)).articles.map(a=>a.id),[article.id]);
    assert.deepEqual((await repo.readFor(editor)).authors.map(a=>a.username),['darkyyy']);
    revision=await verifyMcpRoute(url,editor,wrong,article.id);
    await assert.rejects(write(editor,{action:'article',article:{...article,id:second.id}}),/FORBIDDEN/);
    await assert.rejects(write(editor,{action:'article',article:{...article,author:second.author}}),/AUTHOR_FORBIDDEN/);
    for(const action of ['delete','discard','import','author','topic'])await assert.rejects(write(editor,{action,id:article.id,author:authors[0],articles:[],topics:[]}),/FORBIDDEN/);
    await write(owner,{action:'publish',article,path:'/news/games/db-test'});
    await write(editor,{action:'article',article:{...article,title:'Private version'}});
    const snapshot=await repo.read();assert.equal(snapshot.articles.find(a=>a.id===article.id).title,'Private version');assert.equal(snapshot.published[0].article.title,'Public version');assert.equal(snapshot.owners[article.id],editor);
    await assert.rejects(repo.write(editor,{action:'article',article,revision:revision-1}),/REVISION_CONFLICT/);
    await assert.rejects(write(owner,{action:'publish',article,path:'/news/games/new-url'}),/PATH_CONFLICT/);
    async function direct(actor,sql,values=[]){await db.query('begin;set local role esports_studio_adapter');try{if(actor)await db.query("select set_config('article_room.actor',$1,true)",[actor]);return await db.query(sql,values);}finally{await db.query('rollback');}}
    await assert.rejects(direct(editor,'update article_room.articles set published=null where id=$1',[article.id]),/FORBIDDEN/);
    await assert.rejects(direct(editor,'delete from article_room.articles where id=$1',[article.id]),/FORBIDDEN/);
    await assert.rejects(direct(editor,'update article_room.articles set created_by=$2 where id=$1',[article.id,other]),/FORBIDDEN/);
    await assert.rejects(direct(editor,'update article_room.articles set draft=$2 where id=$1',[second.id,JSON.stringify(article)]),/FORBIDDEN|constraint/);
    await assert.rejects(direct(editor,"update article_room.settings set authors='[]' where id=1"),/FORBIDDEN/);
    await assert.rejects(direct(editor,"update article_room.settings set topics='[]'::jsonb || '[{}]' where id=1"),/FORBIDDEN/);
    await assert.rejects(direct(editor,'insert into article_room.author_accounts values($1,$2,$3)',['fake',wrong,'fake']),/permission|security/i);
    await assert.rejects(direct(null,"insert into article_room.audit(revision,action) values(99,'forged')"),/security|permission|FORBIDDEN/i);
    await db.query('begin;set local role anon');await assert.rejects(db.query('select * from article_room.articles'),/permission denied/);await db.query('rollback');
    await db.query('begin;set local role authenticated');await assert.rejects(db.query('select * from article_room.author_accounts'),/permission denied/);await db.query('rollback');
    // Exercise the exact held provisioning SQL, including legacy attribution backfill.
    await db.query('insert into public.account_profiles values($1,$2),($3,$4)',[editor,'darkyyy',other,'rupesh_plays']);
    await db.query("select set_config('article_room.actor',$1,false)",[owner]);
    const legacyId='local:'+randomUUID();
    await db.query('insert into article_room.articles(id,draft) values($1,$2)',[legacyId,JSON.stringify({...article,id:legacyId})]);
    await db.query(contributorProvisionSql([{actor:editor,authorId:authors[0].id,username:'darkyyy',contributor:true},{actor:other,authorId:authors[1].id,username:'rupesh_plays',contributor:true}],owner));
    revision++;
    assert.equal((await repo.read()).owners[legacyId],editor);
    assert.equal((await repo.read()).owners[article.id],editor);
    const ownAuthor=(await repo.readFor(editor)).authors[0];
    const updatedAuthor={...ownAuthor,name:'Updated Piyush',gamertag:'NewDarky',photo:{src:'/article-media/author.webp',alt:'Author photo',caption:'',credit:''}};
    await write(editor,{action:'author',author:updatedAuthor});
    const renamed=(await repo.readFor(editor)).authors[0];
    assert.equal(renamed.accountId,editor);assert.equal(renamed.username,'darkyyy');assert.equal(renamed.name,'Updated Piyush');assert.ok(renamed.aliases.includes('Piyush Raj (Darky)'));
    await write(editor,{action:'article',article:{...article,author:'Updated Piyush (NewDarky)'}});
    await assert.rejects(write(editor,{action:'author',author:{...renamed,accountId:other}}),/FORBIDDEN/);
    const currentAuthors=(await repo.read()).authors.map(({accountId,username,...row})=>row);
    for(const mutate of [rows=>{rows.find(row=>row.id===renamed.id).sourceName='Foreign';},rows=>{rows.find(row=>row.id!==renamed.id).name='Hijacked';},rows=>{rows.find(row=>row.id===renamed.id).aliases.push('Rupesh');},rows=>{rows.pop();}]){
      const changed=structuredClone(currentAuthors);mutate(changed);
      await assert.rejects(direct(editor,'update article_room.settings set authors=$1 where id=1',[JSON.stringify(changed)]),/FORBIDDEN/);
    }
    await db.query('delete from esports_studio.members where user_id=$1',[editor]);
    await assert.rejects(repo.readFor(editor),/FORBIDDEN/);await assert.rejects(write(editor,{action:'article',article}),/FORBIDDEN/);
    await db.query('delete from auth.users where id=$1',[other]);
    assert.equal(Number((await db.query('select count(*) from article_room.author_accounts where user_id=$1',[other])).rows[0].count),0);
    assert.equal((await repo.read()).revision,revision);
    assert.equal(Number((await db.query('select count(*) from article_room.audit')).rows[0].count),revision-1);
  }finally{await repo?.close();await db.end().catch(()=>{});if(started)await runtime.stop();await fs.rm(folder,{recursive:true,force:true});}
});
