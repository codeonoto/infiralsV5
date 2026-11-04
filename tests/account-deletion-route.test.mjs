import * as requestBody from "../src/lib/security/request-body.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as proof from '../src/lib/accounts/account-deletion-proof.mjs';
import * as deletionEmail from '../src/lib/accounts/deletion-email.mjs';
import ts from 'typescript';

const source=readFileSync(new URL('../src/app/api/account/deletion/route.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const origin='http://localhost:3001',id='10000000-0000-4000-8000-000000000001',sessionId='20000000-0000-4000-8000-000000000002',email='test@example.invalid';
const ownerKey=createHash('sha256').update(id).digest('hex');
Object.assign(process.env,{MEMBER_PROFILE_ORIGIN:origin,SUPABASE_SECRET_KEY:'test-secret',MEMBER_PROFILE_AUTH_URL:'http://auth.test',NEXT_PUBLIC_SUPABASE_URL:'http://auth.test',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'publishable-test'});
function fixture({verifiedOwner=id,pending=false}={}) {
 const calls=[],jar=new Map(),exports={};
 const status={pending,dueAt:pending?new Date(Date.now()+86400000).toISOString():null,status:pending?'scheduled':null,serverNow:new Date().toISOString()};
 const token='x.'+Buffer.from(JSON.stringify({session_id:sessionId})).toString('base64url')+'.x';
 const auth={getUser:async()=>({data:{user:{id,email,email_confirmed_at:'2026-10-15'}},error:null}),getSession:async()=>({data:{session:{access_token:token}}}),signOut:async()=>{calls.push('signOut');return {error:null};}};
 const service={status:async(owner,sid)=>{assert.equal(owner,id);assert.equal(sid,sessionId);return status;},schedule:async owner=>{assert.equal(owner,id);calls.push('schedule');return status;},cancel:async()=>{calls.push('cancel');return {...status,pending:false};},expedite:async owner=>{assert.equal(owner,id);calls.push('expedite');},run:async owner=>{assert.equal(owner,id);calls.push('run');return {deleted:1,retry:0};}};
 new Function('require','exports',compiled)(name=>name.includes('security/request-body')?requestBody:name==='node:crypto'?{createHash}:name==='next/headers'?{cookies:async()=>({get:name=>jar.has(name)?{value:jar.get(name)}:undefined,set:(name,value)=>jar.set(name,value),delete:name=>jar.delete(name),getAll:()=>[]})}:name.includes('supabase-js')?{createClient:()=>({auth:{signInWithOtp:async input=>{assert.equal(input.email,email);assert.equal(input.options.shouldCreateUser,false);calls.push('send');return {error:null};},verifyOtp:async()=>({data:{user:{id:verifiedOwner},session:{access_token:'ephemeral'}},error:null}),signOut:async()=>({error:null})}})}:name.includes('supabase/server')?{createClient:async()=>({auth})}:name.includes('member-profile/server')?{accountDeletions:()=>service}:{...proof,...deletionEmail},exports);
 const request=(body,extra={})=>new Request(origin+'/api/account/deletion',{method:'POST',headers:{origin,'Content-Type':'application/json','X-Profile-Owner':ownerKey,...extra},body:JSON.stringify(body)});
 const authorize=(stage='verified')=>jar.set('infirals_account_deletion',proof.createDeletionProof(id,email,stage,'test-secret',Date.now(),pending?'delete_now':'schedule'));
 return {post:exports.POST,request,calls,authorize,jar};
}
test('cross-origin, wrong owner, forged proof and missing confirmation cannot schedule or delete',async()=>{
 const f=fixture();
 for(const request of [f.request({action:'delete_now',confirmation:'DELETE'},{origin:'https://outside.test'}),f.request({action:'schedule',confirmation:'DELETE'},{'X-Profile-Owner':'different'}),f.request({action:'delete_now',confirmation:'DELETE'}),f.request({action:'schedule',confirmation:'DELETE',owner:id})])assert.ok((await f.post(request)).status>=400);
 f.authorize();assert.equal((await f.post(f.request({action:'delete_now',confirmation:'delete'}))).status,403);
 assert.deepEqual(f.calls,[]);
});
test('only the current owner can receive verification and a different verified identity is refused',async()=>{
 const f=fixture({verifiedOwner:'other'});
 assert.equal((await f.post(f.request({action:'send',captchaToken:'captcha-test'}))).status,200);
 assert.equal((await f.post(f.request({action:'verify',code:'123456'}))).status,400);
 assert.equal((await f.post(f.request({action:'schedule',confirmation:'DELETE'}))).status,403);
 assert.deepEqual(f.calls,['send']);
});
test('verified deletion separates reversible scheduling, cancellation and explicit permanent deletion',async()=>{
 const scheduled=fixture();scheduled.authorize();assert.equal((await scheduled.post(scheduled.request({action:'schedule',confirmation:'DELETE'}))).status,200);assert.deepEqual(scheduled.calls,['schedule']);assert.equal(scheduled.jar.size,0);
 const cancelled=fixture({pending:true});assert.equal((await cancelled.post(cancelled.request({action:'cancel'}))).status,200);assert.deepEqual(cancelled.calls,['cancel']);
 const now=fixture({pending:true});now.authorize();assert.equal((await now.post(now.request({action:'delete_now',confirmation:'DELETE'}))).status,200);assert.deepEqual(now.calls,['expedite','run','signOut']);
});

test('a deactivation proof cannot be reused for immediate permanent deletion',async()=>{
 const f=fixture();f.authorize();
 assert.equal((await f.post(f.request({action:'delete_now',confirmation:'DELETE'}))).status,403);
 assert.deepEqual(f.calls,[]);
});
