import * as requestBody from "../src/lib/security/request-body.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {sessionDevice} from '../src/lib/accounts/session-device.mjs';
const compiled=ts.transpileModule(readFileSync('src/app/api/account/sessions/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const id='10000000-0000-4000-8000-000000000001',sid='20000000-0000-4000-8000-000000000002',origin='http://localhost:3001',owner=createHash('sha256').update(id).digest('hex');
Object.assign(process.env,{MEMBER_PROFILE_ORIGIN:origin,MEMBER_PROFILE_AUTH_URL:'https://auth.invalid',NEXT_PUBLIC_SUPABASE_URL:'https://auth.invalid'});
function fixture() {
 const exports={},calls=[],token='x.'+Buffer.from(JSON.stringify({session_id:sid})).toString('base64url')+'.x';
 const repository={transaction:async(subject,role,fn)=>{assert.equal(subject,id);assert.equal(role,'service_role');return fn({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{value:sql.includes('revoke_')?{removed:1,currentRemoved:args[1]===sid}:[{id:sid,agent:'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0',current:true}]}]};}});}};
 new Function('require','exports',compiled)(name=>name.includes('security/request-body')?requestBody:name==='node:crypto'?{createHash}:name==='next/headers'?{cookies:async()=>({getAll:()=>[],delete:()=>{}})}:name.includes('supabase/server')?{createClient:async()=>({auth:{getUser:async()=>({data:{user:{id}}}),getSession:async()=>({data:{session:{access_token:token}}}),signOut:async()=>{calls.push('signOut');}}})}:name.includes('member-profile/server')?{accountDeletions:()=>({repository})}:{sessionDevice},exports);
 const request=(body,headers={})=>new Request(origin+'/api/account/sessions',{method:body?'POST':'GET',headers:{origin,'X-Profile-Owner':owner,...headers},...(body?{body:JSON.stringify(body)}:{})});
 return {exports,request,calls};
}
test('reported device families distinguish desktop, mobile and tablet without fabricating a hostname',()=>{
 assert.deepEqual(sessionDevice('Mozilla/5.0 (Windows NT 10.0) Chrome/130.0'),{device:'desktop',name:'Windows PC',browser:'Chrome'});
 assert.equal(sessionDevice('Mozilla/5.0 (Linux; Android 14; Tablet) Chrome/130.0').device,'tablet');
 assert.equal(sessionDevice('Mozilla/5.0 (Linux; Android 14) Chrome/130.0').device,'tablet');
 assert.equal(sessionDevice('Mozilla/5.0 (iPhone) Safari/605.1').device,'mobile');
 assert.deepEqual(sessionDevice('node'),{device:'unknown',name:'Unknown device',browser:'Browser unavailable'});
});
test('sessions response strips user-agent and token data; wrong owner cannot access SQL',async()=>{
 const f=fixture();assert.equal((await f.exports.GET(f.request(null,{'X-Profile-Owner':'wrong'}))).status,403);assert.equal(f.calls.length,0);
 const response=await f.exports.GET(f.request());assert.equal(response.status,200);const text=await response.text();assert.ok(text.includes('Windows PC'));assert.ok(!text.includes('agent'));assert.ok(!text.includes('access_token'));
});
test('cross-origin, malformed and oversized requests cannot revoke sessions',async()=>{
 const f=fixture();for(const req of [f.request({action:'others'},{origin:'https://outside.invalid'}),f.request({action:'one',sessionId:'invalid'}),f.request({action:'others',sessionId:sid}),f.request({action:'one',sessionId:sid,extra:true}),f.request({action:'others'},{'content-length':'9999'})])assert.ok((await f.exports.POST(req)).status>=400);assert.equal(f.calls.length,0);
});
test('revocation uses only verified owner/current id and clears local sign-in only for current session',async()=>{
 const f=fixture();assert.equal((await f.exports.POST(f.request({action:'others'}))).status,200);assert.deepEqual(f.calls[0].args,[sid,null,true]);assert.equal(f.calls.includes('signOut'),false);
 assert.equal((await f.exports.POST(f.request({action:'one',sessionId:sid}))).status,200);assert.equal(f.calls.includes('signOut'),true);
});
