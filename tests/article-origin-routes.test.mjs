import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

const moduleURL=source=>'data:text/javascript,'+encodeURIComponent(source);
const identityURL=moduleURL('export const identity={actor:"test-owner",role:"owner"};export async function requireAdminIdentity(){return identity;}');
const stubs={
  '@/lib/esports/admin-page-access':identityURL,
  '@/lib/admin/article-media':moduleURL('export const normalizeArticleUploads=()=>{throw Error("Unexpected write");};'),
  '@/lib/admin/article-logo-copy':moduleURL('export const copyArticleTeamLogos=value=>Promise.resolve(value);'),
  '@/lib/admin/article-workspace':moduleURL('export const readArticleWorkspace=()=>({});export const writeArticleWorkspace=()=>{throw Error("Unexpected write");};export const validWorkspaceCommand=()=>false;export const articlePublishErrors=()=>[];'),
  '@/lib/admin/article-room':moduleURL('export const articleRoomRecords=()=>[];export const articleEditorCatalog=()=>({topics:[]});'),
  '@/lib/admin/article-preview-store':moduleURL('export const validPreviewArticle=()=>false;export const articlePreviewErrors=()=>[];export const saveArticlePreview=()=>{throw Error("Unexpected preview");};'),
};
registerHooks({resolve(specifier,context,nextResolve){
  if(stubs[specifier])return {url:stubs[specifier],shortCircuit:true};
  if(specifier.startsWith('@/'))return nextResolve(new URL('../src/'+specifier.slice(2)+(specifier.endsWith('.mjs')?'':'.ts'),import.meta.url).href,context);
  return nextResolve(specifier,context);
}});
const {identity}=await import(identityURL);
const workspace=await import('../src/app/api/admin/articles/workspace/route.ts');
const preview=await import('../src/app/api/admin/articles/preview/route.ts');
const {studioOriginAllowed}=await import('../src/lib/esports/studio-origin.ts');
const request=(headers={})=>new Request('http://localhost:3100/api/admin/articles/workspace',{
  method:'POST',headers:{host:'infirals.in',origin:'https://infirals.in','content-type':'text/plain',...headers},body:'{}',
});

for(const [name,route] of [['save',workspace],['preview',preview]]){
  test(`article ${name} accepts the public Origin behind Oracle and keeps validation`,async()=>{
    const previous=process.env.ESPORTS_STUDIO_ORIGIN;process.env.ESPORTS_STUDIO_ORIGIN='https://infirals.in';
    try{
      assert.equal((await route.POST(request())).status,415);
      assert.equal((await route.POST(request({'content-type':'application/json'}))).status,400);
    }finally{if(previous===undefined)delete process.env.ESPORTS_STUDIO_ORIGIN;else process.env.ESPORTS_STUDIO_ORIGIN=previous;}
  });
  test(`article ${name} rejects foreign origins, missing origins, spoofed hosts and cross-site requests`,async()=>{
    const previous=process.env.ESPORTS_STUDIO_ORIGIN;process.env.ESPORTS_STUDIO_ORIGIN='https://infirals.in';
    try{
      for(const headers of [{origin:'https://other.example'},{origin:''},{host:'other.example','x-forwarded-host':'infirals.in'},{'sec-fetch-site':'cross-site'}])assert.equal((await route.POST(request(headers))).status,403);
      identity.role='game_editor';
      assert.equal((await route.POST(request())).status,403);
    }finally{identity.role='owner';if(previous===undefined)delete process.env.ESPORTS_STUDIO_ORIGIN;else process.env.ESPORTS_STUDIO_ORIGIN=previous;}
  });
}

test('local development allows loopback aliases only on the configured port',()=>{
  const local=port=>new Request(`http://localhost:${port}/api/admin/articles/workspace`,{headers:{host:`127.0.0.1:${port}`,origin:`http://127.0.0.1:${port}`}});
  assert.equal(studioOriginAllowed(local(3001),'http://localhost:3001',true),true);
  assert.equal(studioOriginAllowed(local(3002),'http://localhost:3001',true),false);
  assert.equal(studioOriginAllowed(local(3001),'http://localhost:3001',false),false);
});
