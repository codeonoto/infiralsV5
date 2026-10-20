import assert from 'node:assert/strict';
import test from 'node:test';
import {musicReference,musicURL,validMusic} from '../src/lib/member-profile/music.mjs';

test('JioSaavn selections roundtrip and reject arbitrary URL data',()=>{
 for(const kind of ['jiosaavn_track','jiosaavn_playlist']){const value={kind,id:'rjkrTnma'};assert.equal(validMusic(value),true);assert.deepEqual(musicReference(musicURL(value)),{...value,url:musicURL(value)});}
 assert.equal(musicReference('jiosaavn:track:../secret'),null);
});

test('Audius selections persist a bounded track or playlist ID',()=>{
  for(const kind of ['audius_track','audius_playlist']) {
    const value={kind,id:'blQ8b'};
    assert.equal(validMusic(value),true);
    assert.deepEqual(musicReference(musicURL(value)),{...value,url:musicURL(value)});
  }
  for(const value of ['audius:track:../bad','audius:track:a','audius:playlist:<iframe>'])assert.equal(musicReference(value),null);
});

test('SoundCloud public track and playlist links roundtrip without sharing parameters',()=>{
  for(const [input,kind] of [['https://soundcloud.com/sanjoy/tumhiho?si=share','soundcloud_track'],['https://m.soundcloud.com/artist/sets/hindi-songs/','soundcloud_playlist']]) {
    const value=musicReference(input);assert.equal(value.kind,kind);assert.deepEqual(musicReference(musicURL(value)),value);
  }
  for(const input of ['https://soundcloud.com.evil.test/artist/song','https://secret@soundcloud.com/artist/song','https://soundcloud.com/artist','https://soundcloud.com/artist/not-sets/playlist','https://soundcloud.com/artist/song/extra/path']) assert.equal(musicReference(input),null);
});

test('YouTube and YouTube Music share links normalize to one saved song',()=>{
  for(const link of ['https://music.youtube.com/watch?v=dQw4w9WgXcQ&si=share','https://youtu.be/dQw4w9WgXcQ?si=share','https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890abcdefgh']) {
    const value=musicReference(link);
    assert.equal(value.kind,'youtube_video');assert.equal(value.id,'dQw4w9WgXcQ');
    assert.equal(musicURL(value),'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  }
});
test('stable playlists and existing Spotify selections roundtrip',()=>{
  for(const link of ['https://music.youtube.com/playlist?list=OLAK5uy_1234567890abc&si=share','https://www.youtube.com/playlist?list=PL1234567890abcdefgh','https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=share']) {
    const value=musicReference(link);assert.ok(value);assert.ok(validMusic(value));assert.deepEqual(musicReference(musicURL(value)),value);
  }
});
test('reject arbitrary hosts, credentials, invalid IDs, and generated radio mixes',()=>{
  for(const link of ['https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ','https://secret@youtube.com/watch?v=dQw4w9WgXcQ','http://youtube.com/watch?v=dQw4w9WgXcQ','https://youtube.com:444/watch?v=dQw4w9WgXcQ','javascript:alert(1)','https://youtube.com/watch?v=bad','https://youtube.com/playlist?list=RDdQw4w9WgXcQ','https://youtube.com/channel/dQw4w9WgXcQ']) assert.equal(musicReference(link),null,link);
  for(const value of [null,{}, {kind:'iframe',id:'dQw4w9WgXcQ'},{kind:'youtube_video',id:'<script>'}]) assert.equal(validMusic(value),false);
});
