import test from 'node:test';
import assert from 'node:assert/strict';
import {youtubeSubscriberStatistics,createChannelStatistics,withConnectionStatistics} from '../src/lib/member-profile/connection-statistics.mjs';

test('subscriber counts preserve zero and distinguish hidden, missing and malformed data',()=>{
 assert.deepEqual(youtubeSubscriberStatistics({statistics:{subscriberCount:'0',hiddenSubscriberCount:false}}),{count:0,subscriberCountHidden:false});
 assert.deepEqual(youtubeSubscriberStatistics({statistics:{subscriberCount:'70',hiddenSubscriberCount:false}}),{count:70,subscriberCountHidden:false});
 assert.deepEqual(youtubeSubscriberStatistics({statistics:{subscriberCount:'70',hiddenSubscriberCount:true}}),{subscriberCountHidden:true});
 for(const raw of ['-1','Infinity','1.5','9007199254740992',undefined]) assert.deepEqual(youtubeSubscriberStatistics({statistics:{subscriberCount:raw,hiddenSubscriberCount:false}}),{});
 assert.deepEqual(youtubeSubscriberStatistics({}),{});
});
test('public statistics use a fixed host, server-only key, bounded cache and deduplicated requests',async()=>{
 const id='UC'+'A'.repeat(22), url='https://youtube.com/channel/'+id;
 let calls=0,clock=0;
 const values=new Map(),inflight=new Map();
 const read=createChannelStatistics({key:()=> 'PRIVATE_KEY',now:()=>clock,values,inflight,fetcher:async(target,options)=>{
  calls++; assert.equal(target.origin,'https://www.googleapis.com');assert.equal(target.searchParams.get('id'),id);
  assert.equal(target.searchParams.has('key'),false);assert.equal(options.headers['X-Goog-Api-Key'],'PRIVATE_KEY');
  return Response.json({items:[{id,statistics:{hiddenSubscriberCount:false,subscriberCount:'70'}}]});
 }});
 const [a,b]=await Promise.all([read(url),read(url)]);
 assert.equal(calls,1);assert.equal(a.count,70);assert.deepEqual(a,b);assert.equal(JSON.stringify(a).includes('PRIVATE_KEY'),false);
 await read(url);assert.equal(calls,1);clock=15*60*1000+1;await read(url);assert.equal(calls,2);
 await read('https://evil.test/channel/'+id);assert.equal(calls,2);
 assert.equal(inflight.size,0);
});
test('provider failure is unavailable, never a fabricated zero or a profile failure',async()=>{
 const read=createChannelStatistics({key:()=> 'key',values:new Map(),inflight:new Map(),fetcher:async()=>new Response('',{status:403})});
 assert.deepEqual(await read('https://youtube.com/channel/UC'+'A'.repeat(22)),{});
});
test('only verified matching identities receive stats and the public DTO stays sanitized',async()=>{
 let calls=0;
 const read=async()=>{calls++;return {count:70};};
 const connection={provider:'youtube',label:'Channel',url:'https://youtube.com/channel/UC'+'A'.repeat(22)};
 const unverified=await withConnectionStatistics({connections:[connection]},read);assert.equal(calls,0);assert.equal(unverified.connections[0].count,undefined);
 const owner={profile:{socialLinks:[connection]},connections:[{...connection,verifiedAt:'2026-10-15'}]};
 assert.equal((await withConnectionStatistics(owner,read)).connections[0].count,70);
 const stale={...owner,profile:{socialLinks:[{...connection,label:'Changed'}]}};
 assert.equal((await withConnectionStatistics(stale,read)).connections[0].count,undefined);
 const visitor=await withConnectionStatistics({username:'member',connections:[{...connection,verified:true}]},read);
 assert.equal(visitor.connections[0].count,70);assert.equal(JSON.stringify(visitor).includes('externalId'),false);assert.equal('profile' in visitor,false);
});
