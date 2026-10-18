import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {createRequire} from 'node:module';
import sharp from 'sharp';
const require=createRequire(import.meta.url);
const compiled=ts.transpileModule(fs.readFileSync('src/app/u/[username]/opengraph-image.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function image(value,status=200){const exports={};new Function('require','exports',compiled)(id=>id.includes('public-page')?{publicPage:async()=>({value,status})}:require(id),exports);return exports.default;}
test('social share image renders public identity at 1200 by 630 without requiring an avatar',async()=>{
 const response=await image({displayName:'Player One',username:'player_one',bio:'Gaming and community.'})({params:Promise.resolve({username:'player_one'})});
 assert.equal(response.status,200);const bytes=Buffer.from(await response.arrayBuffer());const metadata=await sharp(bytes).metadata();assert.equal(metadata.width,1200);assert.equal(metadata.height,630);
 fs.mkdirSync('output/qa',{recursive:true});fs.writeFileSync('output/qa/profile-share-preview.png',bytes);
});
test('unavailable and invalid profiles do not generate a public identity card',async()=>{
 assert.equal((await image(null,404)({params:Promise.resolve({username:'unknown'})})).status,404);
 assert.equal((await image(null)({params:Promise.resolve({username:'../private'})})).status,404);
});
