import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizeArticleCommand,scopeArticleWorkspace} from '../src/lib/admin/article-permissions.mjs';
import {workspaceLinks,canOpenDashboard} from '../src/lib/esports/studio-permissions.mjs';
import {authorProfilePath,publicAuthorProfiles} from '../src/lib/content/author-profile.ts';

const actor={actor:'darky',role:'article_editor'},own='local:10000000-0000-4000-8000-000000000001',foreign='local:20000000-0000-4000-8000-000000000002';
const author={id:'darky-author',accountId:'darky',username:'darkyyy',name:'Piyush Raj',gamertag:'Darky',sourceName:'Piyush Raj (Darky)',title:'',bio:'',photo:null};
const article={id:own,author:'Piyush Raj (Darky)'};
const workspace={version:1,revision:1,articles:[article,{id:foreign,author:'Rupesh'}],published:[{article:{id:foreign}}],authors:[author,{...author,id:'other',accountId:'rupesh'}],topics:[],owners:{[own]:'darky',[foreign]:'rupesh'}};

test('contributors create/edit their own fixed-author drafts and cannot change another article',()=>{
  assert.doesNotThrow(()=>authorizeArticleCommand(actor,workspace,{action:'article',article}));
  assert.throws(()=>authorizeArticleCommand(actor,workspace,{action:'article',article:{...article,id:foreign}}),/FORBIDDEN/);
  assert.throws(()=>authorizeArticleCommand(actor,workspace,{action:'article',article:{...article,author:'Rupesh'}}),/AUTHOR_FORBIDDEN/);
  assert.throws(()=>authorizeArticleCommand(actor,workspace,{action:'article',article:{...article,id:'legacy-existing-id'}}),/FORBIDDEN/);
  for(const action of ['publish','delete','discard','author','topic','import'])assert.throws(()=>authorizeArticleCommand(actor,workspace,{action,article}),/FORBIDDEN/);
  for(const role of [null,'member','game_editor'])assert.throws(()=>authorizeArticleCommand({...actor,role},workspace,{action:'article',article}),/FORBIDDEN/);
  assert.throws(()=>authorizeArticleCommand(actor,{...workspace,authors:[]},{action:'article',article}),/AUTHOR_FORBIDDEN/);
});

test('contributor snapshots exclude other drafts/publication snapshots and other account bindings',()=>{
  const scoped=scopeArticleWorkspace(actor,workspace);
  assert.deepEqual(scoped.articles,[article]);assert.deepEqual(scoped.published,[]);
  assert.deepEqual(scoped.authors,[author]);assert.deepEqual(scoped.owners,{[own]:'darky'});
  assert.equal(scopeArticleWorkspace({...actor,role:'owner'},workspace),workspace);
});

test('workspace menu and dashboard scope preserve owners and exclude normal accounts',()=>{
  assert.deepEqual(workspaceLinks('article_editor').map(row=>row.href),['/admin/articles']);
  assert.equal(canOpenDashboard('article_editor'),false);
  for(const role of ['owner','coowner'])assert.deepEqual(workspaceLinks(role).map(row=>row.href),['/admin','/admin/articles','/admin/esports']);
  for(const role of [undefined,null,'member'])assert.deepEqual(workspaceLinks(role),[]);
});

test('public bylines link to the bound visitor profile without exposing account IDs',()=>{
  const profiles=publicAuthorProfiles([article.author],[author]);
  assert.equal(authorProfilePath(article.author,profiles),'/u/darkyyy');
  assert.equal(authorProfilePath('Unknown',profiles),null);
  assert.equal('accountId' in profiles[0],false);
  assert.equal(authorProfilePath(article.author,[{...profiles[0],username:'//evil'}]),null);
});

test('contributors edit only their own public author identity and cannot rebind an account',()=>{
 assert.doesNotThrow(()=>authorizeArticleCommand(actor,workspace,{action:'author',author:{...author,name:'Updated name',gamertag:'New tag',photo:{src:'/article-media/photo.webp',alt:'Photo',caption:'',credit:''}}}));
 for(const fields of [{id:'other'},{accountId:'rupesh'},{username:'rupesh'},{sourceName:'Rupesh'},{aliases:['Rupesh']},{bio:'Changed protected field'},{title:'Owner'},{extra:'forged'}])assert.throws(()=>authorizeArticleCommand(actor,workspace,{action:'author',author:{...author,...fields}}),/FORBIDDEN/);
 assert.throws(()=>authorizeArticleCommand(actor,{...workspace,authors:[]},{action:'author',author}),/FORBIDDEN/);
 for(const row of workspace.authors)assert.doesNotThrow(()=>authorizeArticleCommand({...actor,role:'owner'},workspace,{action:'author',author:row}));
});
