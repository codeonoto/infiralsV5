import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {newEditorArticle} from '../src/lib/admin/article-editor-model.ts';
import {applyWorkspaceCommand,readArticleWorkspace,writeArticleWorkspace,validWorkspaceCommand} from '../src/lib/admin/article-workspace.ts';
import {projectArticleWorkspace} from '../src/lib/admin/article-workspace-projection.ts';

test('author edits and photo framing survive reload and retain previous bylines',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'infirals-authors-'));
  try{
    const author={id:'author:test',sourceName:'Original',name:'First name',gamertag:'Player',title:'Editor',bio:'Gaming writer',photo:{src:'/assets/profile.png',alt:'Portrait',caption:'',credit:'',frames:{card:{x:25,y:60,zoom:1.5}}}};
    await writeArticleWorkspace({action:'author',revision:0,author},directory);
    await writeArticleWorkspace({action:'author',revision:1,author:{...author,name:'Second name'}},directory);
    const saved=await readArticleWorkspace(directory);
    assert.equal(saved.authors.length,1);
    assert.equal(saved.authors[0].name,'Second name');
    assert.deepEqual(saved.authors[0].photo,author.photo);
    assert.deepEqual(saved.authors[0].aliases,['First name (Player)']);
    await assert.rejects(writeArticleWorkspace({action:'author',revision:2,author:{...author,id:'author:duplicate',sourceName:'',name:'First name'}},directory),/AUTHOR_CONFLICT/);
    assert.equal((await readArticleWorkspace(directory)).revision,2);
    assert.equal(validWorkspaceCommand({action:'author',revision:2,author:{...author,photo:{...author.photo,src:'javascript:alert(1)'}}}),false);
    assert.equal(validWorkspaceCommand({action:'author',revision:2,author:{...author,name:''}}),false);
    assert.equal(validWorkspaceCommand({action:'author',revision:2,author:{...author,photo:{...author.photo,frames:{card:{x:200,y:50,zoom:1}}}}}),false);
  }finally{await rm(directory,{recursive:true,force:true});}
});

test('article and topic saves persist to disk and stale writes leave the saved file intact',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'infirals-articles-'));
  try{
    const article={...newEditorArticle('news'),title:'Draft on disk'},topic={id:'games',kind:'news',label:'Games',accent:'#123456'};
    assert.equal((await readArticleWorkspace(directory)).revision,0);
    await writeArticleWorkspace({action:'article',revision:0,article},directory);
    assert.equal((await readArticleWorkspace(directory)).articles[0].title,'Draft on disk');
    await assert.rejects(writeArticleWorkspace({action:'topic',revision:0,topic},directory),/REVISION_CONFLICT/);
    await writeArticleWorkspace({action:'topic',revision:1,topic},directory);
    assert.deepEqual((await readArticleWorkspace(directory)).topics,[topic]);
    const saved=await readFile(path.join(directory,'workspace.json'),'utf8');
    assert.equal(JSON.parse(saved).revision,2);
    await writeArticleWorkspace({action:'discard',revision:2,id:article.id},directory);
    assert.equal((await readArticleWorkspace(directory)).articles.length,0);
    await writeFile(path.join(directory,'workspace.json'),'broken');
    await assert.rejects(readArticleWorkspace(directory));
  }finally{await rm(directory,{recursive:true,force:true});}
});
test('concurrent saves at one revision cannot silently overwrite each other',async()=>{
  const directory=await mkdtemp(path.join(tmpdir(),'infirals-articles-'));
  try{
    const results=await Promise.allSettled([1,2].map(n=>writeArticleWorkspace({action:'article',revision:0,article:{...newEditorArticle(),title:`Draft ${n}`}},directory)));
    assert.equal(results.filter(row=>row.status==='fulfilled').length,1);
    assert.equal((await readArticleWorkspace(directory)).articles.length,1);
  }finally{await rm(directory,{recursive:true,force:true});}
});
test('invalid topics, unsafe articles, published discards and bad revisions are rejected',()=>{
  assert.equal(validWorkspaceCommand({action:'discard',revision:0,id:'N-published'}),false);
  assert.equal(validWorkspaceCommand({action:'article',revision:-1,article:newEditorArticle()}),false);
  assert.equal(validWorkspaceCommand({action:'topic',revision:0,topic:{id:'../bad',label:'Bad',kind:'news',accent:'#123456'}}),false);
  assert.equal(validWorkspaceCommand({action:'article',revision:0,article:{...newEditorArticle(),banner:{src:'javascript:alert(1)',alt:'',caption:'',credit:''}}}),false);
});
test('saved edits retain published routing and topic color overrides without mutating public records',()=>{
  const editor={...newEditorArticle(),id:'published-1',topic:'games',title:'Edited'},base=[{id:editor.id,title:'Original',kind:'news',topic:'games',state:'published',path:'/news/games/original',editor:{...editor,title:'Original'}}];
  const topic={id:'games',kind:'news',label:'Renamed',accent:'#abcdef'};
  const result=projectArticleWorkspace(base,[],{articles:[editor],topics:[topic]});
  assert.equal(result.records[0].state,'published');
  assert.equal(result.records[0].path,base[0].path);
  assert.equal(result.records[0].editor.accent,topic.accent);
  assert.equal(result.records[0].pendingChanges,true);
  assert.equal(base[0].title,'Original');
  assert.equal(projectArticleWorkspace(base,[],{articles:[base[0].editor],topics:[]}).records[0].pendingChanges,false);
});

test('delete removes a saved draft or published article and rejects unknown ids',()=>{
  const editor={...newEditorArticle('news'),id:'local:delete-me',title:'Delete me'};
  const current={version:1,revision:0,articles:[editor],topics:[],published:[{article:editor,path:'/news/games/delete-me',updatedAt:new Date().toISOString()}]};
  assert.equal(validWorkspaceCommand({action:'delete',revision:0,id:editor.id}),true);
  assert.equal(validWorkspaceCommand({action:'delete',revision:0,id:''}),false);
  const next=applyWorkspaceCommand(current,{action:'delete',revision:0,id:editor.id});
  assert.equal(next.articles.length,0);
  assert.equal(next.published?.length??0,0);
  assert.equal(next.revision,1);
  assert.throws(()=>applyWorkspaceCommand(current,{action:'delete',revision:0,id:'missing'}),/ARTICLE_NOT_FOUND/);
});

