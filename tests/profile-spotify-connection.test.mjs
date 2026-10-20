import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizationURL,connectionRedirect,exchangeIdentity} from '../src/lib/member-profile/connection-providers.mjs';
const env={PROFILE_CONNECT_SPOTIFY_CLIENT_ID:'client',PROFILE_CONNECT_SPOTIFY_CLIENT_SECRET:'secret'};
test('Spotify uses loopback IP callback and no private email or playback scopes',()=>{
 const redirect=connectionRedirect('spotify','http://localhost:3001',env);
 assert.equal(redirect,'http://127.0.0.1:3001/api/member-profile/connections/spotify/callback');
 const url=new URL(authorizationURL('spotify',redirect,'state','verifier',env));
 assert.equal(url.origin,'https://accounts.spotify.com');assert.equal(url.searchParams.get('scope'),'');assert.equal(url.searchParams.has('client_secret'),false);
});
test('Spotify links immutable account_id and returns only public identity',async()=>{
 let calls=0;
 const fetcher=async(url,options)=>{calls++;if(calls===1){assert.equal(options.headers.Authorization.startsWith('Basic '),true);return Response.json({access_token:'PRIVATE'});}assert.equal(url,'https://api.spotify.com/v1/me');return Response.json({account_id:'stable',id:'public-name',display_name:'Example',email:'private@example.test'});};
 const value=await exchangeIdentity('spotify',new URL('http://localhost:3001/?code=code'),'http://127.0.0.1:3001/api/member-profile/connections/spotify/callback','',env,fetcher);
 assert.deepEqual(value,{externalId:'stable',label:'Example',url:'https://open.spotify.com/user/public-name'});
});
