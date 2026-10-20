import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {createRequire} from 'node:module';
import sharp from 'sharp';
import {profileShareImageId} from '../src/lib/member-profile/share-image-version.mjs';
const require=createRequire(import.meta.url);
const compiled=ts.transpileModule(fs.readFileSync('src/app/u/[username]/opengraph-image.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function imageModule(value,status=200){const exports={};new Function('require','exports',compiled)(id=>id==='sharp'?sharp:id.includes('share-image-version')?{profileShareImageId}:id.includes('public-page')?{publicPage:async()=>({value,status})}:require(id),exports);return exports;}
const image=(value,status)=>imageModule(value,status).default;
test('social share image renders public identity at 600 by 600 without requiring an avatar',async()=>{
 const response=await image({displayName:'Player One',username:'player_one',bio:'Gaming and community.'})({params:Promise.resolve({username:'player_one'})});
 assert.equal(response.status,200);const bytes=Buffer.from(await response.arrayBuffer());const metadata=await sharp(bytes).metadata();assert.equal(metadata.width,600);assert.equal(metadata.height,600);
 fs.mkdirSync('output/qa',{recursive:true});fs.writeFileSync('output/qa/profile-share-preview.png',bytes);
});
test('unavailable and invalid profiles do not generate a public identity card',async()=>{
 assert.equal((await image(null,404)({params:Promise.resolve({username:'unknown'})})).status,404);
 assert.equal((await image(null)({params:Promise.resolve({username:'../private'})})).status,404);
});

test('WebP profile photos are converted and visibly rendered inside the social card',async()=>{
 const original=global.fetch;const webp=await sharp({create:{width:64,height:64,channels:3,background:'#ef2344'}}).webp().toBuffer();
 global.fetch=async()=>new Response(webp,{headers:{'content-type':'image/webp'}});
 try{const response=await image({displayName:'Member',username:'member',bio:'Public bio',avatarURL:'/api/profile-media/10000000-0000-4000-8000-000000000001'})({params:Promise.resolve({username:'member'})});const bytes=Buffer.from(await response.arrayBuffer());fs.writeFileSync('output/qa/share-photo-test.png',bytes);const pixel=await sharp(bytes).extract({left:300,top:300,width:1,height:1}).raw().toBuffer();assert.ok(pixel[0]>180&&pixel[1]<100,'avatar photo must be visible, not a blank circle');}finally{global.fetch=original;}
});
test("thumbnail enumeration does not depend on a second profile lookup",async()=>{assert.equal((await imageModule(null,503).generateImageMetadata({params:{username:"member"}}))[0].id,profileShareImageId());});

test("build-time image enumeration never reads request data for unresolved usernames",async()=>{assert.deepEqual(await imageModule(null).generateImageMetadata({params:{}}),[]);});

test("temporary public data failures still deliver the brand thumbnail",async()=>{assert.equal((await image(null,503)({params:Promise.resolve({username:"member"})})).status,200);});
