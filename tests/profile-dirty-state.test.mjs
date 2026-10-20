import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotKey,libraryDraftKey} from '../src/components/account/profile-design/profile-dirty-state.ts';
test('saved values stay clean when the server changes object field order',()=>{
 assert.equal(snapshotKey({notifications:{games:true,community:false},name:'Member'}),snapshotKey({name:'Member',notifications:{community:false,games:true}}));
 assert.notEqual(snapshotKey(['a','b']),snapshotKey(['b','a']));
});
test('refreshed catalog metadata does not create unsaved library warnings',()=>{
 const saved=[{gameId:'g',provider:'manual',username:'',mode:'manual',status:'Playing',hours:10,completion:0,rank:'',favorite:false,game:{name:'Game',categories:['Sports']}}];
 const refreshed=[{...saved[0],game:{name:'Game',categories:['Sports','Simulation'],icon:'new.png'}}];
 assert.equal(libraryDraftKey(saved),libraryDraftKey(refreshed));
 for(const patch of [{favorite:true},{hours:11},{status:'Completed'},{username:'new'}])assert.notEqual(libraryDraftKey(saved),libraryDraftKey([{...saved[0],...patch}]));
 assert.notEqual(libraryDraftKey(saved),libraryDraftKey([]));
});
