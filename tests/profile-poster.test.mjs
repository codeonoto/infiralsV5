import test from 'node:test';
import assert from 'node:assert/strict';
import {profilePosterSnapshot,posterArtwork,posterWidth,posterHeight} from '../src/components/account/profile-design/profile-poster.ts';

const game={gameId:'sample',title:'A saved game',category:'Sandbox',hours:null,completion:0,rank:'',source:'Manual',ownerId:'PRIVATE_CANARY'};
const value={username:'poster_test',displayName:'A saved name',bio:'A saved bio',pronouns:'none',location:'',appearance:{start:'#abcdef',end:'#fedcba',mode:'dark',text:'#fff9e8',internal:'PRIVATE_CANARY'},connections:[{provider:'youtube',label:'Saved label',url:'https://example.test',verified:false,count:0,countSource:'manual',providerToken:'PRIVATE_CANARY'}],favourites:Array.from({length:8},(_,i)=>({...game,gameId:String(i)})),progress:{xp:0,level:0,fill:0,remaining:500,unlocked:0,achievementTotal:6,claims:'PRIVATE_CANARY'},gameActivities:{available:true,records:[game],ownerId:'PRIVATE_CANARY'},spotify:{kind:'soundcloud_track',id:'saved/track',secret:'PRIVATE_CANARY'},email:'PRIVATE_CANARY',dob:'PRIVATE_CANARY',friends:['PRIVATE_CANARY']};

test('snapshot excludes private fields even when nested in an otherwise public record',()=>{
  const result=profilePosterSnapshot(value,'/protected/character');
  assert.ok(!JSON.stringify(result).includes('PRIVATE_CANARY'));
  assert.equal(result.characterURL,'/protected/character');assert.equal(result.bio,value.bio);
  assert.equal(result.favourites.length,6);assert.deepEqual(result.favourites.map(g=>g.gameId),['0','1','2','3','4','5']);
  assert.equal(result.connections[0].count,0);assert.equal(result.favourites[0].hours,null);assert.equal(result.favourites[0].completion,0);
  assert.equal(result.progress.level,0);assert.equal(posterWidth,2700);assert.equal(posterHeight,3600);
});

test('hidden counts, unavailable activities and no-character choice are preserved',()=>{
  const result=profilePosterSnapshot({...value,connections:[{...value.connections[0],count:undefined,subscriberCountHidden:true}],gameActivities:{available:false},spotify:null,progress:undefined,favourites:[]});
  assert.equal(result.connections[0].subscriberCountHidden,true);assert.equal(result.connections[0].count,undefined);
  assert.deepEqual(result.gameActivities,{available:false,records:undefined});assert.equal(result.characterURL,undefined);assert.equal(result.spotify,null);assert.equal(result.progress,undefined);
});

function artworkHarness(){
  const previous=Object.fromEntries(['window','fetch','FileReader'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));const requests=[];
  globalThis.window={location:{origin:'https://local.test'}};
  globalThis.FileReader=class{readAsDataURL(){this.result='data:image/png;base64,aW1hZ2U=';this.onload();}};
  globalThis.fetch=async(url,options)=>{requests.push({url:String(url),...options});return new Response(new Blob(['image']));};
  return {requests,restore(){for(const[key,descriptor]of Object.entries(previous)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}};
}

test('artwork keeps per-request authorization and separate query strings; external requests omit credentials',async()=>{
  const h=artworkHarness();try{
    const signal=new AbortController().signal;
    await posterArtwork('/private-media?viewer=one',signal);await posterArtwork('/private-media?viewer=two',signal);await posterArtwork('https://images.test/avatar.png',signal);
    assert.deepEqual(h.requests.map(r=>r.credentials),['same-origin','same-origin','omit']);assert.ok(h.requests.every(r=>r.cache==='no-store'&&r.signal===signal&&r.mode==='cors'));
    assert.notEqual(h.requests[0].url,h.requests[1].url);
  }finally{h.restore();}
});

test('unavailable or cancelled artwork fails rather than silently omitting the selected image',async()=>{
  const h=artworkHarness();try{
    globalThis.fetch=async()=>new Response(null,{status:403});await assert.rejects(()=>posterArtwork('/character',new AbortController().signal),/artwork could not be loaded/);
    const controller=new AbortController();globalThis.fetch=async()=>{controller.abort();return new Response(new Blob(['image']));};
    await assert.rejects(()=>posterArtwork('/character',controller.signal),{name:'AbortError'});
    await assert.rejects(()=>posterArtwork('javascript:alert(1)',new AbortController().signal),/cannot be exported/);
  }finally{h.restore();}
});

 test('public CDN raster artwork is fetched through the bounded same-origin proxy',async()=>{
  const h=artworkHarness();try{await posterArtwork('https://cdn2.steamgriddb.com/icon/abc123.png',new AbortController().signal);assert.ok(h.requests[0].url.startsWith('https://local.test/api/profile-poster/artwork?src='));assert.equal(h.requests[0].credentials,'same-origin');}finally{h.restore();}
 });
