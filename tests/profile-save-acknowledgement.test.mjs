import test from 'node:test';
import assert from 'node:assert/strict';
import {acknowledgeSnapshot} from '../src/components/account/profile-design/profile-save-acknowledgement.ts';
test('a slow save acknowledgement preserves subsequent favorite changes for the next request',()=>{
 const sent=[{id:'a',favorite:true},{id:'b',favorite:false}],current=[{id:'a',favorite:true},{id:'b',favorite:true}];
 assert.equal(acknowledgeSnapshot(current,sent,sent),current);
});
test('removing or adding a game during a save survives its older response',()=>{
 const sent=[{id:'a'}],removed=[],added=[...sent,{id:'b'}];
 assert.equal(acknowledgeSnapshot(removed,sent,sent),removed);
 assert.equal(acknowledgeSnapshot(added,sent,sent),added);
});
test('unchanged snapshot takes server normalization and a completed queue becomes clean',()=>{
 const sent=[{id:'a',hours:1.23}],confirmed=[{id:'a',hours:1.2}];
 assert.equal(acknowledgeSnapshot(sent,sent,confirmed),confirmed);
 assert.equal(acknowledgeSnapshot(confirmed,confirmed,confirmed),confirmed);
});
