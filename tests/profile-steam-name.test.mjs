import test from 'node:test';
import assert from 'node:assert/strict';
import {createSteamProfile} from '../src/lib/member-profile/steam-profile.mjs';
import {withConnectionStatistics} from '../src/lib/member-profile/connection-statistics.mjs';
import {exchangeIdentity} from '../src/lib/member-profile/connection-providers.mjs';
const id='76561198000000001',url=`https://steamcommunity.com/profiles/${id}`;
const xml=`<profile><steamID64>${id}</steamID64><steamID><![CDATA[Player & Friends]]></steamID></profile>`;
test('Steam display lookup accepts only the fixed host and matching Steam ID; concurrent reads share one lookup',async()=>{
 let calls=0;
 const read=createSteamProfile({cache:new Map(),inflight:new Map(),fetcher:async(target)=>{calls++;assert.equal(target,url+'/?xml=1');return new Response(xml);}});
 assert.deepEqual(await read('https://evil.test/profiles/'+id),{});
 assert.deepEqual(await Promise.all([read(url),read(url)]),[{displayName:'Player & Friends'},{displayName:'Player & Friends'}]);
 assert.equal(calls,1);
 const wrong=createSteamProfile({cache:new Map(),inflight:new Map(),fetcher:async()=>new Response(xml.replace(id,'76561198000000002'))});
 assert.deepEqual(await wrong(url),{displayName:'Steam account'});
});
test('existing saved Steam identity keeps proof matching and persistence fields while gaining a display name',async()=>{
 const owner={profile:{gamingLinks:[{provider:'steam',handle:id,url}]},connections:[{provider:'steam',label:id,url,verifiedAt:'2026-10-15'}]};
 const result=await withConnectionStatistics(owner,undefined,undefined,async()=>({displayName:'Player'}));
 assert.equal(result.connections[0].displayName,'Player');
 assert.equal(result.connections[0].label,id);
 assert.equal(result.profile.gamingLinks[0].handle,id);
});
test('Steam authorization obtains the name only after signed identity verification succeeds',async()=>{
 const redirect='http://localhost:3001/api/member-profile/connections/steam/callback';
 const callback=new URL(redirect);
 const fields={state:'state','openid.ns':'http://specs.openid.net/auth/2.0','openid.mode':'id_res','openid.op_endpoint':'https://steamcommunity.com/openid/login','openid.return_to':redirect+'?state=state','openid.identity':'https://steamcommunity.com/openid/id/'+id,'openid.claimed_id':'https://steamcommunity.com/openid/id/'+id,'openid.signed':'op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle'};
 for(const [key,value] of Object.entries(fields))callback.searchParams.set(key,value);
 let calls=0;
 const result=await exchangeIdentity('steam',callback,redirect,'',{},async(target)=>{
  calls++;
  if(calls===1){assert.equal(target,'https://steamcommunity.com/openid/login');return new Response('is_valid:true\n');}
  assert.equal(target,url+'/?xml=1');return new Response(xml);
 });
 assert.deepEqual(result,{externalId:id,label:'Player & Friends',url});
});
