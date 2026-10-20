import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {authorizationURL,connectionRedirect,exchangeIdentity,providerAvailability} from '../src/lib/member-profile/connection-providers.mjs';
import {callbackRelay,callbackPath} from '../scripts/instagram-callback-relay.mjs';

const env={PROFILE_CONNECT_INSTAGRAM_CLIENT_ID:'test-id',PROFILE_CONNECT_INSTAGRAM_CLIENT_SECRET:'test-secret',PROFILE_CONNECT_INSTAGRAM_OAUTH_ENABLED:'true'};
const redirect='https://test.trycloudflare.com'+callbackPath;

test('Instagram defaults to manual linking even when developer credentials exist',()=>{
  const held={...env,PROFILE_CONNECT_INSTAGRAM_OAUTH_ENABLED:'false'};
  assert.equal(providerAvailability('instagram',held).available,false);
  assert.equal(providerAvailability('instagram',{...held,PROFILE_CONNECT_INSTAGRAM_OAUTH_ENABLED:undefined}).available,false);
  assert.throws(()=>authorizationURL('instagram',redirect,'state','verifier',held),{code:'PROVIDER_UNAVAILABLE'});
});
test('Instagram requests basic access only and keeps credentials server side',()=>{
  const url=new URL(authorizationURL('instagram',redirect,'state','verifier',env));
  assert.equal(url.origin,'https://www.instagram.com');
  assert.equal(url.searchParams.get('scope'),'instagram_business_basic');
  assert.equal(url.searchParams.get('redirect_uri'),redirect);
  assert.equal(url.searchParams.get('state'),'state');
  assert.equal(url.searchParams.has('client_secret'),false);
  assert.equal(connectionRedirect('instagram','http://localhost:3001',{PROFILE_CONNECT_INSTAGRAM_REDIRECT_URI:redirect}),redirect);
  for (const origin of ['https://infirals.in','https://evil.test']) assert.throws(()=>connectionRedirect('instagram',origin,{PROFILE_CONNECT_INSTAGRAM_REDIRECT_URI:redirect}),{code:'PROVIDER_UNAVAILABLE'});
  for (const value of ['http://test.test'+callbackPath,redirect+'?target=bad',redirect.replace(callbackPath,'/other')]) assert.throws(()=>connectionRedirect('instagram','http://localhost:3001',{PROFILE_CONNECT_INSTAGRAM_REDIRECT_URI:value}),{code:'PROVIDER_UNAVAILABLE'});
});
test('Instagram accepts documented token shapes and only reads provider identity',async()=>{
  for (const nested of [true,false]) {
    const calls=[];
    const result=await exchangeIdentity('instagram',new URL('http://localhost:3001'+callbackPath+'?code=one-use-code&username=forged'),redirect,'verifier',env,async(url,options)=>{
      calls.push([url,options]);
      if(calls.length===1) {const token={access_token:'PRIVATE_TOKEN'};return Response.json(nested?{data:[token]}:token);}
      return Response.json({user_id:'123456789',username:'_ig_sblockgamer__'});
    });
    assert.deepEqual(result,{externalId:'123456789',label:'_ig_sblockgamer__',url:'https://instagram.com/_ig_sblockgamer__'});
    assert.equal(calls[0][1].body.get('redirect_uri'),redirect);
    assert.equal(calls[1][0],'https://graph.instagram.com/v26.0/me?fields=user_id,username');
    assert.equal(calls[1][1].headers.Authorization,'Bearer PRIVATE_TOKEN');
    assert.equal(JSON.stringify(result).includes('PRIVATE_TOKEN'),false);
  }
});
test('relay exposes only callback and never forwards files, sessions or supplied destinations',async()=>{
  const server=createServer(callbackRelay);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const origin='http://127.0.0.1:'+server.address().port;
    for(const path of ['/','/.env.local','/account/profile/edit','/api/account/sessions']) assert.equal((await fetch(origin+path)).status,404);
    assert.equal((await fetch(origin+callbackPath,{method:'POST'})).status,404);
    assert.equal((await fetch(origin+callbackPath+'?code=x')).status,400);
    const query='?state='+'a'.repeat(43)+'&code=test';
    const response=await fetch(origin+callbackPath+query,{redirect:'manual'});
    assert.equal(response.status,303);
    assert.equal(response.headers.get('location'),'http://localhost:3001'+callbackPath+query);
    assert.equal(response.headers.get('referrer-policy'),'no-referrer');
    assert.equal((await fetch(origin+callbackPath+query+'&target=https://evil.test',{redirect:'manual'})).status,400);
  } finally {await new Promise(resolve=>server.close(resolve));}
});
