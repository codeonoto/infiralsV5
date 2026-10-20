import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {ProfileApi} from '../src/lib/member-profile/api.mjs';
import {ProfileError} from '../src/lib/member-profile/errors.mjs';

const profile={displayName:'Music test',firstName:'',lastName:'',dob:'2000-01-01',bio:'',pronouns:'none',location:'',avatarAssetId:null,avatarPreference:'initials',character:{kind:'none',galleryId:null,assetId:null},appearance:{mode:'light',start:'#AABBCC',end:'#112233'},socialLinks:[],gamingLinks:[],favouriteGameIds:[],spotify:{kind:'jiosaavn_track',id:'rjkrTnma'}};
function fixture(admit=async()=>{}) {
  const writes=[];
  const repository={transaction:async(_subject,_role,work)=>work({}),member:async()=>{},apiReceipt:async()=>null,admit,mutation:async(_subject,name,args)=>{writes.push({name,args});return {profile:JSON.parse(args[0]),profileRevision:2};}};
  const api=new ProfileApi(repository,{}, {enabled:true,authURL:'https://auth.example',anonKey:'test',origin:'http://localhost:3001'});
  api.subject=async()=>randomUUID();
  const save=value=>api.handle(new Request('http://localhost:3001/api/member-profile',{method:'PATCH',headers:{origin:'http://localhost:3001','content-type':'application/json'},body:JSON.stringify({contractVersion:'member-profile-v2',profile:value,expectedRevision:1,requestKey:randomUUID()})}),'');
  return {save,writes};
}
test('music save succeeds without external requests when the music provider rate limits',async context=>{
  const upstream=context.mock.method(globalThis,'fetch',async()=>new Response('',{status:429}));
  const {save,writes}=fixture();
  const response=await save(profile);
  assert.equal(response.status,200);
  assert.equal(writes.length,1);
  assert.deepEqual((await response.json()).profile.spotify,profile.spotify);
  assert.equal(upstream.mock.callCount(),0);
});
test('music save still rejects malformed provider IDs before writing',async()=>{
  const {save,writes}=fixture();
  const response=await save({...profile,spotify:{kind:'jiosaavn_track',id:'../invalid'}});
  assert.equal(response.status,400);assert.equal(writes.length,0);
});
test('music save retains the application admission rate limit',async()=>{
  const {save,writes}=fixture(async()=>{throw new ProfileError('RATE_LIMITED');});
  const response=await save(profile);
  assert.equal(response.status,429);assert.equal(writes.length,0);
});

test('SoundCloud song can replace JioSaavn only through the explicit music save',async context=>{
  const upstream=context.mock.method(globalThis,'fetch',async()=>new Response('',{status:429}));
  const {save,writes}=fixture();
  const spotify={kind:'soundcloud_track',id:'artist/song'};
  const response=await save({...profile,spotify});
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).profile.spotify,spotify);
  assert.equal(writes.length,1);assert.equal(upstream.mock.callCount(),0);
});

test('SoundCloud music save rejects malformed links before writing',async()=>{
  const {save,writes}=fixture();
  const response=await save({...profile,spotify:{kind:'soundcloud_track',id:'https://evil.example/song'}});
  assert.equal(response.status,400);assert.equal(writes.length,0);
});
