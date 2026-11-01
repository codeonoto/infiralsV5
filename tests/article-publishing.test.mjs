import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {newEditorArticle} from '../src/lib/admin/article-editor-model.ts';
import {articleCompletion} from '../src/lib/admin/article-editor-model.ts';
import {projectArticleWorkspace} from '../src/lib/admin/article-workspace-projection.ts';
import {writeArticleWorkspace,readArticleWorkspace,validWorkspaceCommand,articlePublishErrors,workspaceDirectory} from '../src/lib/admin/article-workspace.ts';

const complete=()=>({...newEditorArticle('news'),title:'Test publication',summary:'A verified test summary.',author:'Test author',topic:'games',publishedAt:'2026-10-01T10:00',coverageDate:'2026-10-01',banner:{src:'/images/creator-studio.webp',alt:'A recording setup',caption:'',credit:''},sections:[{id:'first',title:'First section',text:'Article body.',image:null,placement:'above',children:[]}],sources:[{id:'source-1',title:'Example source',url:'https://example.com/source',publisher:'Example'}],relatedIds:['N-GAME-MW4-LAUNCH-20261022']});

test('five-step progress survives reopen, draft edits, unchanged saves and republishing',async()=>{
 const directory=await mkdtemp(path.join(tmpdir(),'article-progress-'));
 const article=complete(),url='/news/games/progress-test';
 const reopen=async()=>{const saved=await readArticleWorkspace(directory);return projectArticleWorkspace([],[],saved).records[0];};
 try{
  assert.equal(articleCompletion(article).percent,80);
  await writeArticleWorkspace({action:'publish',revision:0,article,path:url},directory);
  let record=await reopen();assert.equal(articleCompletion(record.editor,record.publishedEditor).percent,100);
  await writeArticleWorkspace({action:'article',revision:1,article:JSON.parse(JSON.stringify(article))},directory);
  record=await reopen();assert.equal(articleCompletion(record.editor,record.publishedEditor).published,true);
  const edited={...article,title:'Changed title'};
  await writeArticleWorkspace({action:'article',revision:2,article:edited},directory);
  record=await reopen();assert.equal(articleCompletion(record.editor,record.publishedEditor).percent,80);assert.equal(record.pendingChanges,true);
  await writeArticleWorkspace({action:'publish',revision:3,article:edited,path:url},directory);
  record=await reopen();assert.equal(articleCompletion(record.editor,record.publishedEditor).percent,100);assert.equal(record.pendingChanges,false);
 }finally{await rm(directory,{recursive:true,force:true});}
});

test('review requires a source and a related article, and validates added links',()=>{
 const article=complete();assert.equal(articleCompletion(article).review,true);
 assert.equal(articleCompletion({...article,sources:[]}).review,false);
 assert.equal(articleCompletion({...article,relatedIds:[]}).review,false);
 for(const url of ['','javascript:alert(1)','https://user:pass@example.com'])assert.equal(articleCompletion({...article,sources:[{id:'s',title:'Source',url,publisher:''}]}).review,false);
 assert.equal(articleCompletion({...article,sources:[{id:'s',title:'Source',url:'https://example.com/source',publisher:''}]}).review,true);
 assert.equal(articleCompletion({...article,relatedIds:[article.id]}).review,false);
 const reordered=Object.fromEntries(Object.entries(article).reverse());
 assert.equal(articleCompletion(reordered,article).published,true);
});
test('publish persists a separate snapshot; later draft saves do not change public content',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'article-publish-'));
  try{
    const article=complete();
    await writeArticleWorkspace({action:'article',revision:0,article},directory);
    assert.equal((await readArticleWorkspace(directory)).published,undefined);
    await writeArticleWorkspace({action:'publish',revision:1,article,path:'/news/games/test-publication'},directory);
    await writeArticleWorkspace({action:'article',revision:2,article:{...article,title:'Private revision'}},directory);
    const saved=await readArticleWorkspace(directory);
    assert.equal(saved.articles[0].title,'Private revision');
    assert.equal(saved.published[0].article.title,article.title);
    assert.equal(saved.published[0].path,'/news/games/test-publication');
    await assert.rejects(writeArticleWorkspace({action:'discard',revision:3,id:article.id},directory),/PUBLISHED_DISCARD/);
    await assert.rejects(writeArticleWorkspace({action:'publish',revision:3,article,path:'/news/games/changed-url'},directory),/PATH_CONFLICT/);
    await assert.rejects(writeArticleWorkspace({action:'publish',revision:3,article:{...article,id:'local:other'},path:'/news/games/test-publication'},directory),/PATH_CONFLICT/);
    assert.equal((await readArticleWorkspace(directory)).revision,3);
  }finally{await rm(directory,{recursive:true,force:true});}
});
test('publication rejects incomplete content, future dates, unsafe paths and section images without alt',()=>{
  const article=complete();
  assert.deepEqual(articlePublishErrors(article),[]);
  for(const edit of [{title:''},{author:''},{topic:'../bad'},{banner:null},{publishedAt:'2099-01-01T00:00'},{coverageDate:'2026-02-30'},{sources:[{id:'s',title:'bad',url:'javascript:alert(1)',publisher:''}]}])assert.ok(articlePublishErrors({...article,...edit}).length);
  assert.equal(validWorkspaceCommand({action:'publish',revision:0,article,path:'//evil.example/a'}),false);
  assert.ok(articlePublishErrors({...article,sections:[{...article.sections[0],image:{...article.banner,alt:''}}]}).length);
});
test('section completion accepts a heading with completed subsections but rejects empty content',()=>{
  const article=complete(),section=article.sections[0];
  const completion=sections=>articleCompletion({...article,sections}).sections;
  assert.equal(completion([{...section,text:'',children:[{...section,id:'child'}]}]),true);
  assert.equal(completion([{...section,text:'',children:[{...section,id:'child',text:''}]}]),false);
  assert.equal(completion([{...section,title:''}]),false);
  assert.equal(completion([]),false);
  assert.equal(completion([{...section,text:'',codeBlocks:[{id:'code',text:'npm run dev',language:'sh',caption:''}]}]),true);
});

test('incomplete publication needs explicit force confirmation and persists a separate live snapshot',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'article-force-publish-'));
  const article={...complete(),summary:'',author:'',banner:null,sections:[]};
  const command={action:'publish',revision:0,article,path:'/news/games/force-publication'};
  try{
    assert.equal(validWorkspaceCommand(command),false);
    assert.equal(validWorkspaceCommand({...command,force:false}),false);
    assert.equal(validWorkspaceCommand({...command,force:'true'}),false);
    assert.deepEqual(articlePublishErrors(article,true),[]);
    await writeArticleWorkspace({...command,force:true},directory);
    let saved=await readArticleWorkspace(directory);
    assert.deepEqual(saved.published[0].article,article);
    assert.equal(articleCompletion(saved.articles[0],saved.published[0].article).published,true);
    await writeArticleWorkspace({action:'article',revision:1,article:{...article,summary:'Private edit'}},directory);
    saved=await readArticleWorkspace(directory);
    assert.equal(saved.published[0].article.summary,'');
    await assert.rejects(writeArticleWorkspace({...command,revision:2,path:'/news/games/changed',force:true},directory),/PATH_CONFLICT/);
    await assert.rejects(writeArticleWorkspace({...command,force:true},directory),/REVISION_CONFLICT/);
  }finally{await rm(directory,{recursive:true,force:true});}
});

test('force publishing keeps safe links, valid dates, valid topics and payload protections',()=>{
  const article=complete(),command={action:'publish',revision:0,article,path:'/news/games/force-test',force:true};
  for(const edit of [{topic:'../bad'},{publishedAt:'2099-01-01T00:00'},{publishedAt:''},{coverageDate:'2026-02-30'},{sources:[{id:'s',title:'Bad',url:'javascript:alert(1)',publisher:''}]},{banner:{...article.banner,src:'javascript:alert(1)'}}]){
    assert.equal(validWorkspaceCommand({...command,article:{...article,...edit}}),false);
  }
  assert.equal(validWorkspaceCommand({...command,path:'//evil.example/a'}),false);
  assert.equal(validWorkspaceCommand({...command,article:{...article,relatedIds:[article.id]}}),false);
  assert.equal(validWorkspaceCommand({...command,article:{...article,relatedIds:['other','other']}}),false);
  assert.equal(validWorkspaceCommand({...command,article:{...article,banner:{...article.banner,alt:''}}}),false);
  assert.ok(articlePublishErrors({...article,banner:{...article.banner,alt:''}},true).some(issue=>issue.tab==='cover'));
  assert.deepEqual(articlePublishErrors({...article,banner:null},true),[]);
});

test('production refuses a transient or relative storage directory',()=>{
  const env={NODE_ENV:process.env.NODE_ENV,ARTICLE_WORKSPACE_DIRECTORY:process.env.ARTICLE_WORKSPACE_DIRECTORY};
  try{process.env.NODE_ENV='production';delete process.env.ARTICLE_WORKSPACE_DIRECTORY;assert.throws(workspaceDirectory,/WORKSPACE_NOT_CONFIGURED/);process.env.ARTICLE_WORKSPACE_DIRECTORY='relative';assert.throws(workspaceDirectory,/WORKSPACE_NOT_CONFIGURED/);process.env.ARTICLE_WORKSPACE_DIRECTORY=path.resolve('output/qa/persistent');assert.equal(workspaceDirectory(),process.env.ARTICLE_WORKSPACE_DIRECTORY);}
  finally{for(const [key,value] of Object.entries(env))if(value===undefined)delete process.env[key];else process.env[key]=value;}
});
test('two application processes cannot overwrite the same workspace revision',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'article-process-lock-'));
  try{
    const code=`import {writeArticleWorkspace} from './src/lib/admin/article-workspace.ts';try{await writeArticleWorkspace({action:'topic',revision:0,topic:{id:process.argv[2],kind:'news',label:'Test',accent:'#123456'}},process.argv[1]);console.log('saved');}catch(e){if(e.message==='REVISION_CONFLICT')console.log('conflict');else throw e;}`;
    const run=id=>new Promise((resolve,reject)=>{const child=spawn(process.execPath,['--conditions=react-server','--import','./tests/register-typescript.mjs','--input-type=module','--eval',code,directory,id],{windowsHide:true});let out='',err='';child.stdout.on('data',v=>out+=v);child.stderr.on('data',v=>err+=v);child.on('error',reject);child.on('exit',status=>status===0?resolve(out.trim()):reject(Error(err)));});
    const outcomes=await Promise.all([run('first'),run('second')]);
    assert.deepEqual(outcomes.sort(),['conflict','saved']);
    assert.equal((await readArticleWorkspace(directory)).revision,1);
  }finally{await rm(directory,{recursive:true,force:true});}
});
