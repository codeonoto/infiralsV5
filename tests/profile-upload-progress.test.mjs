import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const compiled=ts.transpileModule(fs.readFileSync('src/lib/member-profile/client.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
test('upload reports byte progress then indeterminate validation with the same owner and form',async()=>{
 let request;const events=[];
 class XHR{upload={};headers={};open(method,url){this.method=method;this.url=url;}setRequestHeader(k,v){this.headers[k]=v;}send(body){this.body=body;request={body,headers:this.headers,withCredentials:this.withCredentials};this.upload.onprogress({loaded:50,total:100,lengthComputable:true});this.upload.onload();this.status=200;this.responseText=JSON.stringify({assetId:'ready'});this.onload();}}
 const exports={};new Function('exports','XMLHttpRequest',compiled)(exports,XHR);
 const body=new FormData();body.set('requestKey','same-key');
 assert.deepEqual(await exports.profileFetch('/assets','POST',body,'owner',undefined,v=>events.push(v)),{assetId:'ready'});
 assert.equal(request.body,body);assert.equal(request.headers['X-Profile-Owner'],'owner');assert.equal(request.withCredentials,true);
 assert.deepEqual(events.at(-2),{phase:'uploading',loaded:50,total:100});assert.deepEqual(events.at(-1),{phase:'processing',loaded:0,total:null});
});
