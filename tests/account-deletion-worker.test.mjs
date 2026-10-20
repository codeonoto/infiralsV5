import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const source=readFileSync(new URL('../src/lib/accounts/account-deletion-worker.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
test('persistent worker starts immediately, checks each minute, avoids duplicate timers and overlapping work',async()=>{
 process.env.ACCOUNT_DELETION_WORKER_ENABLED='true';delete process.env.NEXT_PHASE;
 let tick,interval,calls=0,release;
 const state={},exports={};
 new Function('require','exports','globalThis','setInterval',compiled)(()=>({}),exports,state,(callback,ms)=>{tick=callback;interval=ms;return {unref(){}};});
 const service={run:()=>{calls++;return new Promise(resolve=>{release=resolve;});}};
 exports.startAccountDeletionWorker(service);await Promise.resolve();assert.equal(calls,1);assert.equal(interval,60000);
 exports.startAccountDeletionWorker(service);tick();assert.equal(calls,1);
 release();await new Promise(resolve=>setImmediate(resolve));tick();await Promise.resolve();assert.equal(calls,2);release();
});
test('build processes do not execute account deletion jobs',()=>{
 process.env.ACCOUNT_DELETION_WORKER_ENABLED='true';process.env.NEXT_PHASE='phase-production-build';
 const exports={};new Function('require','exports','globalThis','setInterval',compiled)(()=>({}),exports,{},()=>{throw Error('BUILD_MUST_NOT_START_WORKER');});
 exports.startAccountDeletionWorker({run:()=>{throw Error('BUILD_MUST_NOT_DELETE');}});
 delete process.env.NEXT_PHASE;
});
