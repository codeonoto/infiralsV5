import test from 'node:test';
import assert from 'node:assert/strict';
import {createTwitchStatistics} from '../src/lib/member-profile/twitch-statistics.mjs';
import {withConnectionStatistics} from '../src/lib/member-profile/connection-statistics.mjs';
function fixture({total=1,fail=false}={}) {
 let clock=0;const calls=[];
 const read=createTwitchStatistics({configuration:()=>({clientId:'TEST_ID',clientSecret:'PRIVATE_SECRET'}),now:()=>clock,fetcher:async(input,options)=>{
  const target=new URL(input);calls.push(target);
  assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');
  assert.ok(['id.twitch.tv','api.twitch.tv'].includes(target.hostname));assert.equal(target.searchParams.has('client_secret'),false);
  if(target.hostname==='id.twitch.tv'){assert.equal(options.method,'POST');assert.equal(options.body.get('grant_type'),'client_credentials');assert.equal(options.body.get('client_secret'),'PRIVATE_SECRET');return Response.json({access_token:'PRIVATE_TOKEN',expires_in:3600});}
  assert.equal(options.headers.Authorization,'Bearer PRIVATE_TOKEN');assert.equal(options.headers['Client-Id'],'TEST_ID');
  if(fail)return new Response('',{status:503});
  if(target.pathname.endsWith('/users'))return Response.json({data:[{id:'123',login:'onoto69'}]});
  assert.equal(target.pathname,'/helix/channels/followers');assert.equal(target.searchParams.get('broadcaster_id'),'123');assert.equal(target.searchParams.has('user_id'),false);
  return Response.json({total,data:[{privateFollower:'NOT_FOR_DTO'}]});
 }});return {read,calls,advance:value=>{clock+=value;}};
}
test('Twitch public count reads total without user OAuth storage or follower details; deduplicates concurrent reads',async()=>{
 const f=fixture();const [a,b]=await Promise.all([f.read('https://twitch.tv/onoto69'),f.read('https://twitch.tv/onoto69')]);
 assert.equal(a.count,1);assert.deepEqual(a,b);assert.equal(f.calls.length,3);assert.deepEqual(Object.keys(a).sort(),['count','statisticsUpdatedAt']);assert.ok(!JSON.stringify(a).includes('PRIVATE'));assert.ok(!JSON.stringify(a).includes('NOT_FOR_DTO'));
 await f.read('https://twitch.tv/onoto69');assert.equal(f.calls.length,3);f.advance(60001);await f.read('https://twitch.tv/onoto69');assert.equal(f.calls.length,5);
});
test('zero is real; malformed counts and upstream errors remain unavailable',async()=>{
 assert.equal((await fixture({total:0}).read('https://twitch.tv/onoto69')).count,0);
 for(const total of [-1,1.5,'1',null])assert.deepEqual(await fixture({total}).read('https://twitch.tv/onoto69'),{});
 assert.deepEqual(await fixture({fail:true}).read('https://twitch.tv/onoto69'),{});
});
test('untrusted targets and absent configuration do not cause provider requests',async()=>{
 const f=fixture();for(const url of ['http://twitch.tv/onoto69','https://evil.test/onoto69','https://twitch.tv/onoto69?token=x','https://twitch.tv/onoto69/extra'])assert.deepEqual(await f.read(url),{});
 assert.equal(f.calls.length,0);assert.deepEqual(await createTwitchStatistics({configuration:()=>({}),fetcher:()=>{throw Error('Must not fetch');}})('https://twitch.tv/onoto69'),{});
});
test('only verified saved Twitch identity receives stats on owner and public DTOs',async()=>{
 let calls=0;const read=async()=>{calls++;return {count:1};},connection={provider:'twitch',label:'onoto69',url:'https://twitch.tv/onoto69'};
 assert.equal((await withConnectionStatistics({connections:[connection]},undefined,read)).connections[0].count,undefined);assert.equal(calls,0);
 assert.equal((await withConnectionStatistics({connections:[{...connection,verified:true}]},undefined,read)).connections[0].count,1);
 const owner={profile:{socialLinks:[connection]},connections:[{...connection,verifiedAt:'2026-10-15'}]};assert.equal((await withConnectionStatistics(owner,undefined,read)).connections[0].count,1);
 owner.profile.socialLinks[0]={...connection,label:'Changed'};assert.equal((await withConnectionStatistics(owner,undefined,read)).connections[0].count,undefined);assert.equal(calls,2);
});
