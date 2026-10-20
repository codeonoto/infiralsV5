import test from 'node:test';
import assert from 'node:assert/strict';
import {searchJioSaavn,getJioSaavnSelection,playableJioSaavnTrack} from '../src/lib/member-profile/jiosaavn.mjs';
const song=(extra={})=>({id:'rjkrTnma',name:'Kesariya &amp; Music',artists:{primary:[{name:'Artist'}]},duration:120,url:'https://www.jiosaavn.com/song/song/id',image:[{url:'https://c.saavncdn.com/cover.jpg'}],downloadUrl:[{url:'https://aac.saavncdn.com/audio.mp4'}],...extra});
test('JioSaavn search returns custom-player metadata and excludes missing streams',async()=>{
 const values=await searchJioSaavn('Kesariya','track',async url=>{assert.equal(url.hostname,'www.jiosaavn.com');return Response.json({success:true,data:{results:[song(),song({downloadUrl:[]})]}});});
 assert.equal(values.length,1);assert.equal(values[0].title,'Kesariya & Music');assert.equal(values[0].artist,'Artist');assert.equal(values[0].src,'https://aac.saavncdn.com/audio.mp4');
});
test('selections validate IDs and bound playlists',async()=>{
 const value=await getJioSaavnSelection('jiosaavn_track','rjkrTnma',async()=>Response.json({success:true,data:[song()]}));assert.equal(value.tracks.length,1);
 await assert.rejects(getJioSaavnSelection('jiosaavn_track','../secret'),/INVALID_SELECTION/);
 await assert.rejects(getJioSaavnSelection('jiosaavn_playlist','123456',async()=>Response.json({success:true,data:{id:'123456',songCount:101}})),/PLAYLIST_TOO_LARGE/);
});
test('provider errors and non-provider URLs fail safely',async()=>{
 assert.equal(playableJioSaavnTrack(song({downloadUrl:[{url:'https://evil.example/audio.mp4'}]})),false);
 await assert.rejects(searchJioSaavn('x'),/INVALID_QUERY/);
 await assert.rejects(searchJioSaavn('Hindi','track',async()=>new Response('',{status:429})),error=>error.status===429);
 await assert.rejects(searchJioSaavn('Hindi','track',async()=>Response.json({success:false})),/UNAVAILABLE/);
});

test('repeated and concurrent searches share one provider request',async()=>{
 let calls=0;
 const fetcher=async()=>{calls++;return Response.json({success:true,data:{results:[song()]}});};
 const [first,second]=await Promise.all([searchJioSaavn('Arijit Singh','track',fetcher),searchJioSaavn(' arijit   singh ','track',fetcher)]);
 assert.deepEqual(first,second);
 await searchJioSaavn('ARIJIT SINGH','track',fetcher);
 assert.equal(calls,1);
});

test('provider cooldown respects Retry-After and does not refetch until it expires',async context=>{
 let now=100000,calls=0;
 context.mock.method(Date,'now',()=>now);
 const fetcher=async()=>{calls++;return calls===1?new Response('',{status:429,headers:{'Retry-After':'90'}}):Response.json({success:true,data:{results:[song()]}});};
 await assert.rejects(searchJioSaavn('First song','track',fetcher),error=>error.status===429&&error.retryAfter===90);
 now+=10000;
 await assert.rejects(searchJioSaavn('Other song','track',fetcher),error=>error.retryAfter===80);
 assert.equal(calls,1);
 now+=80001;
 assert.equal((await searchJioSaavn('Other song','track',fetcher)).length,1);
 assert.equal(calls,2);
});

test('cached songs remain available during provider cooldown',async()=>{
 let calls=0;
 const fetcher=async()=>{calls++;return calls===1?Response.json({success:true,data:{results:[song()]}}):new Response('',{status:429});};
 await searchJioSaavn('Cached song','track',fetcher);
 await assert.rejects(searchJioSaavn('New song','track',fetcher),error=>error.status===429);
 assert.equal((await searchJioSaavn('Cached song','track',fetcher)).length,1);
 assert.equal(calls,2);
});
