import * as requestBody from "../src/lib/security/request-body.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {passwordEmailRedirect} from '../src/lib/accounts/password-email.mjs';

const compiled=ts.transpileModule(readFileSync(new URL('../src/app/api/account/password/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
process.env.MEMBER_PROFILE_ORIGIN='http://localhost:3001';
process.env.MEMBER_PROFILE_AUTH_URL=process.env.NEXT_PUBLIC_SUPABASE_URL='https://auth.example.test';
function fixture(options={}) {
 const calls=[];
 const user={id:'owner',email:'member@example.test',email_confirmed_at:'2026-10-16'};
 const verifier={auth:{
  resetPasswordForEmail:async(email,options)=>{calls.push(['send',email,options]);return {error:null};},
  verifyOtp:async(payload)=>{calls.push(['verify',payload]);return {error:options.invalid?{}:null,data:{session:options.invalid?null:{access_token:'private-token'},user:{id:options.other?'other':'owner'}}};},
  updateUser:async(payload)=>{calls.push(['update',payload]);return {error:null,data:{user}};},
  signOut:async()=>{calls.push(['signout']);return {error:null};},
 }};
 const exports={};
 new Function('require','exports',compiled)(name=>name.includes('security/request-body')?requestBody:name.includes('password-email')?{passwordEmailRedirect}:name==='@supabase/supabase-js'?{createClient:()=>verifier}:name.includes('supabase/server')?{createClient:async()=>({auth:{getUser:async()=>({data:{user:options.loggedOut?null:user},error:null})}})}:{profileRequest:async()=>options.denied?Response.json({error:'denied'},{status:403}):Response.json({emailPasswordEnabled:options.hasPassword ?? false})},exports);
 return {calls,post:(body,origin='http://localhost:3001')=>exports.POST(new Request('http://localhost:3001/api/account/password',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)}))};
}
const save={mode:'add',action:'save',code:'123456',password:'new-long-password'};

test('oversized bodies without Content-Length are stopped before authentication or OTP work',async()=>{
 const f=fixture();
 assert.equal((await f.post({...save,password:'x'.repeat(9000)})).status,413);
 assert.equal(f.calls.length,0);
});
test('password updates require valid OTP belonging to authenticated owner',async()=>{
 for(const options of [{invalid:true},{other:true},{loggedOut:true},{denied:true}]) {
  const f=fixture(options);
  assert.ok((await f.post(save)).status>=400);
  assert.equal(f.calls.some(([action])=>action==='update'),false);
 }
});
test('password route rejects cross-origin requests, missing OTP and caller-selected email',async()=>{
 const f=fixture();
 assert.equal((await f.post(save,'https://outside.example')).status,403);
 assert.equal((await f.post({...save,code:''})).status,400);
 assert.equal((await f.post({...save,email:'other@example.test'})).status,400);
 assert.equal(f.calls.length,0);
});
test('send uses verified account email and requires security check',async()=>{
 const f=fixture();
 assert.equal((await f.post({action:'send',mode:'add',captchaToken:''})).status,400);
 assert.equal((await f.post({action:'send',mode:'add',captchaToken:'test-captcha'})).status,200);
 assert.deepEqual(f.calls,[['send','member@example.test',{captchaToken:'test-captcha',redirectTo:'http://localhost:3001/auth?password_action=first'}]]);
});
test('OTP is verified before update; temporary session is revoked and never returned',async()=>{
 const f=fixture();
 const response=await f.post(save);
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{updated:true});
 assert.deepEqual(f.calls.map(([action])=>action),['verify','update','signout']);
 assert.deepEqual(f.calls[0][1],{email:'member@example.test',token:'123456',type:'recovery'});
});

test('add and change require the actual saved password capability',async()=>{
 for (const [hasPassword,mode] of [[false,'change'],[true,'add']]) {
  const f=fixture({hasPassword});
  assert.equal((await f.post({...save,mode})).status,409);
  assert.equal(f.calls.length,0);
 }
 const f=fixture({hasPassword:true});
 assert.equal((await f.post({...save,mode:'change'})).status,200);
 assert.deepEqual(f.calls.map(([action])=>action),['verify','update','signout']);
});
test('password status comes from saved capability without sending OTP or changing password',async()=>{
 for (const hasPassword of [true,false]) {
  const f=fixture({hasPassword});
  const response=await f.post({action:'status'});
  assert.deepEqual(await response.json(),{hasPassword});
  assert.equal(f.calls.length,0);
 }
});

test('existing-password changes select change email copy, keeping OTP out of the destination',async()=>{
 const f=fixture({hasPassword:true});
 assert.equal((await f.post({action:'send',mode:'change',captchaToken:'test-captcha'})).status,200);
 assert.equal(f.calls[0][2].redirectTo,'http://localhost:3001/auth?password_action=change');
 assert.equal(new URL(f.calls[0][2].redirectTo).searchParams.has('code'),false);
});
