import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPublicChannelStats } from '../src/lib/youtube-public.ts';

test('public catalog pagination, highest views and live classification', async () => {
  const original=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async input=>{
    const url=new URL(input); calls.push(url);
    assert.equal(url.searchParams.get('key'),'test-key');
    if(url.pathname.endsWith('/channels'))return Response.json({items:[{statistics:{subscriberCount:'100',videoCount:'3',viewCount:'1300'},contentDetails:{relatedPlaylists:{uploads:'playlist'}}}]});
    if(url.pathname.endsWith('/playlistItems'))return Response.json(url.searchParams.has('pageToken') ? {items:[{contentDetails:{videoId:'c'}}]} : {items:[{contentDetails:{videoId:'a'}},{contentDetails:{videoId:'b'}}],nextPageToken:'page-two'});
    return Response.json({items:[{id:'a',snippet:{title:'Live',liveBroadcastContent:'none'},statistics:{viewCount:'1000'},liveStreamingDetails:{actualStartTime:'2026-01-01'}},{id:'b',snippet:{title:'Video',liveBroadcastContent:'none'},statistics:{viewCount:'200'}},{id:'c',snippet:{title:'Upcoming',liveBroadcastContent:'upcoming'},statistics:{viewCount:'100'}}]});
  };
  try {
    const stats=await fetchPublicChannelStats('channel','test-key');
    assert.equal(stats.catalogComplete,true);assert.equal(stats.catalogSize,3);assert.equal(stats.liveUploads,1);assert.equal(stats.highest.id,'a');assert.equal(stats.highest.type,'live');assert.equal(stats.uploads,'3');assert.equal(calls.length,4);assert.equal(JSON.stringify(stats).includes('test-key'),false);
  } finally {globalThis.fetch=original;}
});

test('upstream errors never expose API credentials',async()=>{
  const original=globalThis.fetch;globalThis.fetch=async()=>new Response('',{status:403});
  try {await assert.rejects(fetchPublicChannelStats('channel','private-test-key'),error=>error.message==='YouTube request failed (403)'&&!error.message.includes('private-test-key'));}finally{globalThis.fetch=original;}
});
