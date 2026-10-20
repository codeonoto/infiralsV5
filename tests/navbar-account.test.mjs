import test from 'node:test';
import assert from 'node:assert/strict';
import {createNavbarAccountStore} from '../src/components/accounts/navbar-account-store.mjs';
import {Repository} from '../src/lib/member-profile/repository.mjs';

test('navbar consumers share one request and reuse fresh results across route mounts',async()=>{
  let calls=0,time=100000,resolve;
  const store=createNavbarAccountStore(()=>{calls++;return new Promise(done=>{resolve=done;});},{now:()=>time});
  const a=store.refresh(),b=store.refresh(true);assert.equal(a,b);
  await Promise.resolve();assert.equal(calls,1);
  resolve({displayName:'Member'});await a;
  await store.refresh();assert.equal(calls,1);
  time+=30001;const c=store.refresh();await Promise.resolve();assert.equal(calls,2);
  resolve(null);await c;
});
test('sign-out invalidates an in-flight identity response',async()=>{
  let resolve;
  const store=createNavbarAccountStore(()=>new Promise(done=>{resolve=done;}));
  const request=store.refresh();await Promise.resolve();store.clear(null);
  resolve({displayName:'Previous account'});await request;assert.equal(store.getSnapshot(),null);
});
test('navbar projection queries only identity and XP and returns no private owner fields',async()=>{
  const statements=[];
  const repo={member:async()=>{},transaction:async(subject,role,fn)=>{
    assert.equal(role,'service_role');
    return fn({query:async sql=>{statements.push(sql);return {rows:[{username:'member',display_name:'Player',avatar_id:'asset-id',xp:'950',bio:'private'}]};}});
  }};
  const result=await Repository.prototype.navigation.call(repo,'owner');
  assert.deepEqual(result,{signedIn:true,displayName:'Player',avatar:'/api/profile-media/asset-id',level:1,xpFill:90});
  assert.equal(statements.length,1);
  assert.doesNotMatch(statements[0],/library|proofs|auth.identities|notifications/);
});
