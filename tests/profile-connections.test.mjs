import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizationURL,exchangeIdentity,providerAvailability} from '../src/lib/member-profile/connection-providers.mjs';
import {connectionRequest} from '../src/lib/member-profile/connections.mjs';

const redirect='http://localhost:3001/api/member-profile/connections/youtube/callback';
const env={PROFILE_CONNECT_YOUTUBE_CLIENT_ID:'test-client',PROFILE_CONNECT_YOUTUBE_CLIENT_SECRET:'test-secret'};
test('account authorization requires credentials and uses state, PKCE and exact callback',()=>{
 assert.equal(providerAvailability('youtube',{}).available,false);
 assert.equal(providerAvailability('steam',{}).available,true);
 assert.equal(providerAvailability('playstation',{}).available,false);
 assert.throws(()=>authorizationURL('youtube',redirect,'state','verifier',{}),{code:'PROVIDER_UNAVAILABLE'});
 const url=new URL(authorizationURL('youtube',redirect,'state','verifier',env));
 assert.equal(url.origin,'https://accounts.google.com');assert.equal(url.searchParams.get('redirect_uri'),redirect);
 assert.equal(url.searchParams.get('state'),'state');assert.equal(url.searchParams.get('code_challenge_method'),'S256');
 assert.equal(url.searchParams.get('scope'),'https://www.googleapis.com/auth/youtube.readonly');
 assert.equal(url.searchParams.has('client_secret'),false);assert.equal(url.searchParams.has('code_verifier'),false);
});
test('YouTube identity comes from mine=true API, never from callback-supplied user data',async()=>{
 const calls=[];
 const fetcher=async(url,options)=>{calls.push([url,options]);return Response.json(calls.length===1?{access_token:'PRIVATE_TOKEN'}:{items:[{id:'UC'+'A'.repeat(22),snippet:{title:'Provider channel'}}]});};
 const result=await exchangeIdentity('youtube',new URL(redirect+'?code=authorization&username=forged'),redirect,'verifier',env,fetcher);
 assert.deepEqual(result,{externalId:'UC'+'A'.repeat(22),label:'Provider channel',url:'https://youtube.com/channel/UC'+'A'.repeat(22)});
 assert.equal(calls[0][1].body.get('code_verifier'),'verifier');
 assert.equal(new URL(calls[1][0]).searchParams.get('mine'),'true');
 assert.equal(calls[1][1].headers.Authorization,'Bearer PRIVATE_TOKEN');
 assert.equal(JSON.stringify(result).includes('PRIVATE_TOKEN'),false);
 await assert.rejects(exchangeIdentity('youtube',new URL(redirect+'?code=code'),redirect,'verifier',env,async()=>Response.json({})),{code:'PROVIDER_UNAVAILABLE'});
});
test('Steam checks signed return URL before contacting the fixed verification endpoint',async()=>{
 const url=new URL(authorizationURL('steam','http://localhost:3001/api/member-profile/connections/steam/callback','state','verifier',{}));
 assert.equal(url.origin,'https://steamcommunity.com');
 assert.equal(new URL(url.searchParams.get('openid.return_to')).searchParams.get('state'),'state');
 let called=false;
 await assert.rejects(exchangeIdentity('steam',new URL('http://localhost:3001/?openid.mode=id_res&openid.claimed_id=https://evil.test/123'),'http://localhost:3001/callback','',{},async()=>{called=true;}),{code:'FORBIDDEN'});
 assert.equal(called,false);
});
test('callback without browser binding cannot exchange or store a proof',async()=>{
 let called=false;
 const api={configuration:{origin:'http://localhost:3001'},repository:{transaction(){called=true;throw Error('unexpected database access');}}};
 const response=await connectionRequest(api,new Request(redirect+'?state='+'a'.repeat(43)),'connections/youtube/callback','member');
 assert.equal(response.status,303);assert.equal(called,false);
 const target=new URL(response.headers.get('location'));
 assert.equal(target.pathname,'/account/connection-complete');
 assert.equal(target.searchParams.get('panel'),'connections');
 assert.equal(target.searchParams.get('connectionResult'),'failed');
 assert.equal(response.headers.get('referrer-policy'),'no-referrer');
});
test('status lookup binds flow to authenticated owner, provider and browser',async()=>{
 const queries=[];
 const api={configuration:{origin:'http://localhost:3001'},repository:{transaction:async(subject,role,fn)=>{assert.equal(subject,'owner');assert.equal(role,'service_role');return fn({query:async(sql,args)=>{queries.push([sql,args]);return {rows:[]};}});}}};
 await assert.rejects(connectionRequest(api,new Request('http://localhost:3001/api/member-profile/connections/youtube/status?flowId=10000000-0000-4000-8000-000000000001',{headers:{cookie:'profile_connection_browser='+'a'.repeat(43)}}),'connections/youtube/status','owner'),{code:'AUTHORIZATION_EXPIRED'});
 assert.match(queries[0][0],/owner_id=\$2 and provider=\$3 and browser_hash=\$4 and expires_at>now/);
 assert.equal(queries[0][1][1],'owner');assert.equal(queries[0][1][2],'youtube');
});
