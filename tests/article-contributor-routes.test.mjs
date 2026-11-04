import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {randomUUID} from 'node:crypto';

const data=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const stateURL=data(`export const state={actor:'darky',role:'article_editor',writes:0,uploads:0,workspace:{version:1,revision:1,articles:[{id:'local:10000000-0000-4000-8000-000000000001',author:'Darky'},{id:'local:20000000-0000-4000-8000-000000000002',author:'Rupesh'}],topics:[],authors:[{id:'author:darky',accountId:'darky',name:'Darky',gamertag:''}],owners:{'local:10000000-0000-4000-8000-000000000001':'darky','local:20000000-0000-4000-8000-000000000002':'rupesh'}}};`);
const {state}=await import(stateURL);
const policyURL=new URL('../src/lib/admin/article-permissions.mjs',import.meta.url).href;
const stubs={
  'next/navigation':data('export function notFound(){throw Error("NOT_FOUND");}'),
  '@/lib/esports/initial-session':data('export async function esportsInitialAccount(){throw Error("UNEXPECTED_ACCOUNT_LOAD");}'),
  '@/lib/content/registry':data('export const publicContent={list:()=>[]};'),
  '@/content/blog':data('export const blogPosts=[];'),
  '@/lib/admin/operations':data('export async function adminOperations(){throw Error("UNEXPECTED_OPERATIONS_LOAD");}'),
  '@/lib/admin/access':data(`import {state} from '${stateURL}';export async function adminMembers(...args){if(state.role!=='owner')throw Error('UNEXPECTED_DIRECTORY_LOAD');state.directoryArgs=args;return [];}`),
  '@/lib/esports/admin-page-access':data(`import {state} from '${stateURL}';export async function requireAdminIdentity(){if(!state.actor)throw Error('NOT_FOUND');return {actor:state.actor,role:state.role};}`),
  '@/lib/esports/studio-server':data(`import {state} from '${stateURL}';export async function studioActor(){return state.actor;}export function studioRepository(){return {authorization:async()=>({role:state.role})};}`),
  '@/lib/admin/article-workspace':data(`import {state} from '${stateURL}';export function readArticleWorkspace(){return state.workspace;}export function validWorkspaceCommand(value){return ['article','author'].includes(value?.action);}export function articlePublishErrors(){return [];}export function writeArticleWorkspace(command){state.writes++;state.lastCommand=command;return state.workspace;}`),
  '@/lib/admin/article-access':data(`import {state} from '${stateURL}';import {scopeArticleWorkspace} from '${policyURL}';export async function readArticleWorkspaceFor(identity){return scopeArticleWorkspace(identity,state.workspace);}`),
  '@/lib/admin/article-media':data(`import {state} from '${stateURL}';export async function normalizeArticleUploads(value){state.uploads++;return value;}`),
  '@/lib/admin/article-logo-copy':data('export const copyArticleTeamLogos=value=>Promise.resolve(value);'),
  '@/lib/admin/article-room':data('export const articleRoomRecords=()=>[];export const articleEditorCatalog=()=>({topics:[]});'),
  '@/lib/admin/article-preview-store':data('export const validPreviewArticle=value=>!!value?.id;export const articlePreviewErrors=()=>[];export const saveArticlePreview=()=>"snapshot";'),
};
registerHooks({resolve(specifier,context,nextResolve){
  if(stubs[specifier])return {url:stubs[specifier],shortCircuit:true};
  if(specifier.startsWith('@/'))return nextResolve(new URL('../src/'+specifier.slice(2)+(specifier.endsWith('.mjs')?'':'.ts'),import.meta.url).href,context);
  return nextResolve(specifier,context);
}});
const workspace=await import('../src/app/api/admin/articles/workspace/route.ts');
const preview=await import('../src/app/api/admin/articles/preview/route.ts');
const navigation=await import('../src/app/account/workspaces/route.ts');
const {adminOverview}=await import('../src/lib/admin/overview.ts');
const directory=await import('../src/app/api/admin/members/route.ts');
const request=body=>new Request('https://infirals.in/api/admin/articles/workspace',{method:'POST',headers:{host:'infirals.in',origin:'https://infirals.in','content-type':'application/json'},body:JSON.stringify(body)});
process.env.ESPORTS_STUDIO_ORIGIN='https://infirals.in';

test('forged contributor mutations fail before uploads or persistence',async()=>{
  const article=state.workspace.articles[0];
  for(const action of ['publish','delete','discard','author','topic','import'])assert.equal((await workspace.POST(request({action,article,id:article.id,force:true}))).status,403);
  for(const changed of [{...article,author:'SBlock'},{...article,id:state.workspace.articles[1].id}])assert.equal((await workspace.POST(request({action:'article',article:changed}))).status,403);
  assert.equal(state.writes,0);assert.equal(state.uploads,0);
  assert.equal((await workspace.POST(request({action:'article',article:{id:'local:'+randomUUID(),author:'Darky'}}))).status,200);
  assert.equal(state.writes,1);assert.equal(state.uploads,1);
});

test('workspace GET filters drafts and preview cannot impersonate another author',async()=>{
  const response=await workspace.GET();assert.deepEqual((await response.json()).articles,[state.workspace.articles[0]]);
  assert.equal((await preview.POST(request({...state.workspace.articles[0],author:'Rupesh'}))).status,403);
  assert.equal((await preview.POST(request({...state.workspace.articles[0],id:state.workspace.articles[1].id}))).status,403);
  assert.equal((await preview.POST(request(state.workspace.articles[0]))).status,200);
});

test('server menu projection handles signed-out, community, contributor and owner identities',async()=>{
  for(const [actor,role,status,paths] of [[null,null,401,[]],['community','member',200,[]],['darky','article_editor',200,['/admin/articles']],['owner','owner',200,['/admin','/admin/articles','/admin/esports']]]){
    state.actor=actor;state.role=role;
    const response=await navigation.GET(new Request('https://infirals.in/account/workspaces'));
    assert.equal(response.status,status);assert.deepEqual((await response.json()).links.map(link=>link.href),paths);
    assert.equal(response.headers.get('cache-control'),'private, no-store');
  }
});

test('article contributors cannot load the dashboard or staff directory',async()=>{
  state.actor='darky';state.role='article_editor';
  await assert.rejects(adminOverview(),/NOT_FOUND/);
  assert.equal((await directory.GET(new Request('https://infirals.in/api/admin/members'))).status,403);
});


test('account lookup includes assigned users only for owners and author linking cannot be forged',async()=>{
  const previous={actor:state.actor,role:state.role};
  try{
    for(const role of ['article_editor','coowner','admin']){
      state.actor='staff';state.role=role;
      assert.equal((await directory.GET(new Request('https://infirals.in/api/admin/members?candidate=writer&includeAssigned=true'))).status,403);
      const writes=state.writes,uploads=state.uploads;
      assert.equal((await workspace.POST(request({action:'author',author:state.workspace.authors[0],accountLink:{userId:randomUUID(),access:'grant'}}))).status,403);
      assert.equal(state.writes,writes);assert.equal(state.uploads,uploads);
    }
    state.actor='owner';state.role='owner';
    const found=await directory.GET(new Request('https://infirals.in/api/admin/members?candidate=writer&includeAssigned=true'));
    assert.equal(found.status,200);assert.deepEqual(state.directoryArgs,['owner','writer',true]);
    const accountLink={userId:randomUUID(),access:'grant'};
    assert.equal((await workspace.POST(request({action:'author',author:state.workspace.authors[0],accountLink}))).status,200);
    assert.deepEqual(state.lastCommand.accountLink,accountLink);
  }finally{Object.assign(state,previous);}
});
