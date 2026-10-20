import test from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv} from 'node:crypto';
import {localJioSaavnFetch} from '../src/lib/member-profile/jiosaavn-backend.mjs';
import {searchJioSaavn} from '../src/lib/member-profile/jiosaavn.mjs';

function encrypted(value) {
  const key=Buffer.from('38346591');
  const cipher=createCipheriv('des-ede3',Buffer.concat([key,key,key]),null);
  return Buffer.concat([cipher.update(value,'utf8'),cipher.final()]).toString('base64');
}
const rawSong=(media='https://aac.saavncdn.com/song_96.mp4')=>({id:'rjkrTnma',title:'Song',perma_url:'https://www.jiosaavn.com/song/song/id',image:'https://c.saavncdn.com/150x150.jpg',more_info:{duration:'120',artistMap:{primary_artists:[{name:'Artist'}]},encrypted_media_url:encrypted(media)}});

test('local backend searches JioSaavn directly and resolves valid media without the shared host',async context=>{
  const upstream=context.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url.origin,'https://www.jiosaavn.com');assert.equal(url.pathname,'/api.php');
    assert.equal(url.searchParams.get('__call'),'search.getResults');assert.equal(url.searchParams.get('q'),'test song');
    return Response.json({results:[rawSong(),rawSong('https://evil.example/song_96.mp4')]});
  });
  const results=await searchJioSaavn('test song');
  assert.equal(upstream.mock.callCount(),1);assert.equal(results.length,1);
  assert.equal(results[0].src,'https://aac.saavncdn.com/song_320.mp4');
  assert.equal(results[0].artwork,'https://c.saavncdn.com/500x500.jpg');
});

test('local backend resolves saved IDs and skips malformed stream data',async context=>{
  context.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url.searchParams.get('__call'),'song.getDetails');assert.equal(url.searchParams.get('pids'),'rjkrTnma');
    return Response.json({songs:[{...rawSong(),more_info:{encrypted_media_url:'invalid'}}]});
  });
  const result=await (await localJioSaavnFetch(new URL('https://www.jiosaavn.com/songs?ids=rjkrTnma'))).json();
  assert.equal(result.data[0].downloadUrl.length,0);
});

test('upstream rate limits preserve retry instructions and unknown operations never fetch',async context=>{
  const upstream=context.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429,headers:{'Retry-After':'120'}}));
  const limited=await localJioSaavnFetch(new URL('https://www.jiosaavn.com/songs?ids=rjkrTnma'));
  assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'120');
  assert.equal((await localJioSaavnFetch(new URL('https://www.jiosaavn.com/unknown'))).status,400);
  assert.equal(upstream.mock.callCount(),1);
});
