import test from 'node:test';
import assert from 'node:assert/strict';
import {ProfileApi} from '../src/lib/member-profile/api.mjs';
const subject='10000000-0000-4000-8000-000000000001';
function setup(connections=[]) {
 const queries=[];
 const latest={exists:true,profileRevision:1,profile:{socialLinks:[],gamingLinks:[]},connections};
 const db={query:async(sql,args)=>{queries.push({sql,args});return {rows:[]};}};
 const repository={member:async()=>{},snapshot:async()=>latest,owner:async()=>latest,transaction:async(owner,role,fn)=>{assert.equal(owner,subject);return fn(db);}};
 const api=new ProfileApi(repository,{}, {enabled:true,origin:'http://localhost:3001',authURL:'http://auth.test',anonKey:'test'});api.subject=async()=>subject;
 const send=(path,input)=>api.handle(new Request('http://localhost:3001/api/member-profile/'+path,{method:'POST',headers:{origin:'http://localhost:3001','content-type':'application/json'},body:JSON.stringify(input)}),path);
 return {queries,send,latest};
}
test('manual links save under the authenticated owner without granting an OAuth proof',async()=>{
 const {queries,send}=setup();
 const response=await send('connections/manual-link',{provider:'linkedin',label:'Example',url:'https://linkedin.com/in/example',count:0});
 assert.equal(response.status,200);
 const profile=JSON.parse(queries.find(q=>q.sql.includes('save_profile')).args[0]);
 assert.deepEqual(profile.socialLinks,[{provider:'linkedin',label:'Example',url:'https://linkedin.com/in/example'}]);
 assert.equal(queries.some(q=>q.sql.includes('record_proof')),false);
 assert.equal(queries.find(q=>q.sql.startsWith('insert')).args[0],subject);
 assert.equal(queries.find(q=>q.sql.startsWith('insert')).args[4],0);
});
test('manual links without counts do not create a statistic, and gaming never accepts follower counts',async()=>{
 const {send,queries}=setup();
 assert.equal((await send('connections/manual-link',{provider:'spotify',label:'Example',url:'https://open.spotify.com/user/example',count:null})).status,200);
 assert.equal(queries.some(q=>q.sql.startsWith('insert')),false);
 assert.notEqual((await send('connections/manual-link',{provider:'steam',label:'Example',url:'https://steamcommunity.com/id/example',count:1})).status,403);
});
test('verified accounts cannot be overwritten manually or assigned a manual count including Kick',async()=>{
 const {send,latest}=setup([{provider:'youtube',verifiedAt:'2026-10-15',label:'Example',url:'https://youtube.com/@example'}]);
 assert.equal((await send('connections/manual-link',{provider:'youtube',label:'Example',url:'https://youtube.com/@example',count:5})).status,403);
 latest.profile.socialLinks=[{provider:'youtube',label:'Example',url:'https://youtube.com/@example'}];
 assert.equal((await send('connections/manual-count',{provider:'youtube',label:'Example',url:'https://youtube.com/@example',count:5})).status,403);
 latest.connections=[{provider:'kick',verifiedAt:'2026-10-15',label:'Example',url:'https://kick.com/example'}];
 latest.profile.socialLinks=[{provider:'kick',label:'Example',url:'https://kick.com/example'}];
 assert.equal((await send('connections/manual-count',{provider:'kick',label:'Example',url:'https://kick.com/example',count:1})).status,403);
});
