import test from 'node:test';
import assert from 'node:assert/strict';
import {versionedSnapshot,invalidateSnapshots} from '../src/lib/esports/public-snapshot-cache.mjs';

test('unchanged snapshots reuse the payload after a small version check',async()=>{
  const cache=new Map();let time=0,calls=0,payloads=0,version='a';
  const document={catalog:[{id:'event',archive:'large history'}]};
  const load=async previous=>{calls++;if(previous===version)return {version,snapshot:null};payloads++;return {version,snapshot:{...document,revision:version}};};
  const options={now:()=>time};
  const first=await versionedSnapshot(cache,'public',load,options);
  assert.equal(await versionedSnapshot(cache,'public',load,options),first);
  assert.equal(calls,1);
  time=5001;assert.equal(await versionedSnapshot(cache,'public',load,options),first);
  assert.equal(calls,2);assert.equal(payloads,1);
  version='b';time=10002;assert.equal((await versionedSnapshot(cache,'public',load,options)).revision,'b');
  assert.equal(payloads,2);
});

test('parallel requests share one query; a write cannot resurrect an old snapshot',async()=>{
  const cache=new Map();let resolve,calls=0;
  const load=()=>{calls++;return new Promise(done=>{resolve=done;});};
  const first=versionedSnapshot(cache,'public',load);
  const second=versionedSnapshot(cache,'public',load);
  await Promise.resolve();assert.equal(calls,1);
  cache.set('public:live:bgmi',{});cache.set('another:live:bgmi',{});
  invalidateSnapshots(cache,'public');
  resolve({version:'a',snapshot:[]});await Promise.all([first,second]);
  assert.equal(cache.has('public'),false);assert.equal(cache.has('public:live:bgmi'),false);
  assert.equal(cache.has('another:live:bgmi'),true);
});

test('failed reads and invalid unchanged responses fail closed and can retry',async()=>{
  const cache=new Map();
  await assert.rejects(versionedSnapshot(cache,'public',async()=>{throw Error('unavailable');}),/unavailable/);
  assert.equal(cache.has('public'),false);
  await assert.rejects(versionedSnapshot(cache,'public',async()=>({version:'a',snapshot:null})),/PUBLIC_SNAPSHOT_MISSING/);
  assert.deepEqual(await versionedSnapshot(cache,'public',async()=>({version:'a',snapshot:[]})),[]);
});
