import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import * as v from '../src/lib/member-profile/validation.mjs';
import {crop,normalizeImage} from '../src/lib/member-profile/images.mjs';
import {inputHash} from '../src/lib/member-profile/repository.mjs';
import {safeError} from '../src/lib/member-profile/errors.mjs';
import {validProfileLink} from '../src/components/account/profile-design/profile-link-model.ts';

test('profile API enforces three-character display names and the shorter bio limits',()=>{
  const profile={displayName:'ABC',firstName:'',lastName:'',dob:'2000-01-01',bio:'',pronouns:'none',location:'',avatarAssetId:null,avatarPreference:'initials',character:{kind:'none',galleryId:null,assetId:null},appearance:{mode:'light',start:'#AABBCC',end:'#112233'},socialLinks:[],gamingLinks:[],favouriteGameIds:[],spotify:null};
  assert.equal(v.profile(profile).displayName,'ABC');
  for(const displayName of ['A','AB','  AB  ']) assert.throws(()=>v.profile({...profile,displayName}),{code:'FIELD_INVALID'});
  assert.equal(v.profile({...profile,bio:'🙂'.repeat(250)}).bio.length,500);
  assert.equal(v.profile({...profile,bio:Array(50).fill('a').join(' ')}).bio.split(' ').length,50);
  for(const bio of ['🙂'.repeat(251),Array(51).fill('a').join(' ')]) assert.throws(()=>v.profile({...profile,bio}),{code:'FIELD_INVALID'});
});

test('DOB policy rejections keep precise safe codes instead of a generic field error',()=>{
  const held=safeError(Object.assign(new Error('DOB_IMMUTABLE'),{code:'22023'}));
  assert.equal(held.code,'DOB_CORRECTIONS_UNAVAILABLE');assert.equal(held.status,409);
  const exhausted=safeError(Object.assign(new Error('DOB_CHANGE_LIMIT_REACHED'),{code:'22023'}));
  assert.equal(exhausted.code,'DOB_CHANGE_LIMIT_REACHED');assert.equal(exhausted.status,409);
  assert.equal(safeError(new Error('private SQL or profile details')).code,'SERVICE_UNAVAILABLE');
});

test('URL parser parity for every supported provider, credentials, ports and reserved routes',()=>{
  const urls={youtube:'https://youtube.com/@player',instagram:'https://instagram.com/player',x:'https://x.com/player',github:'https://github.com/player',discord:'https://discord.com/users/123456789012345678',linkedin:'https://linkedin.com/in/player',website:'https://example.com/path?q=1#section',twitch:'https://twitch.tv/player',kick:'https://kick.com/player',steam:'https://steamcommunity.com/id/player',riot:'https://account.riotgames.com/',epic:'https://epicgames.com/id/account',xbox:'https://xbox.com/en-us/play/user/player',playstation:'https://profile.playstation.com/player'};
  for(const [provider,url] of Object.entries(urls)) {
    assert.equal(validProfileLink(provider,url),true);assert.ok(v.link(provider,url));
    for(const bad of [url.replace('https:','http:'),url.replace('https://','https://secret@'),url.replace(new URL(url).host,new URL(url).host+':1234'),url+'\\']) {assert.equal(validProfileLink(provider,bad),false);assert.throws(()=>v.link(provider,bad));}
  }
  for(const bad of ['https://github.com/settings','https://github.com/player?token=secret','https://github.com/player#hash','https://github.com.evil.test/player']) assert.throws(()=>v.link('github',bad));
});
test('Library/group bounds, duplicate IDs and manufactured fields are rejected',()=>{
  const record={id:randomUUID(),gameId:'known',provider:'steam',gamertag:'',mode:'manual',status:'Playing',hours:0,completion:0,rank:'',favorite:false};
  assert.equal(v.library([record]).length,1);
  for(const records of [[record,record],[{...record,mode:'linked'}],[{...record,verified:true}],[{...record,hours:Infinity}],[{...record,favorite:'yes'}],Array.from({length:201},(_,i)=>({...record,id:randomUUID(),gameId:String(i)}))]) assert.throws(()=>v.library(records));
  assert.throws(()=>v.groups([{id:randomUUID(),name:'',friendIds:[]}]));
  assert.throws(()=>v.groups([{id:randomUUID(),name:'Group',friendIds:[record.id,record.id]}]));
  assert.throws(()=>v.uuid('not-an-id'));assert.throws(()=>v.revision('1'));assert.throws(()=>v.text('x\0',0,60));
  assert.equal(v.text(' e\u0301 ',1,60),'é');
});
test('Normalized HTTP hashes are independent of JSON property order',()=>{
  assert.equal(inputHash({b:[{z:1,a:2}],a:3}),inputHash({a:3,b:[{a:2,z:1}]}));
  assert.notEqual(inputHash({a:1}),inputHash({a:2}));
});
test('Entire body stream is bounded without trusting Content-Length',async()=>{
  const request=new Request('http://localhost',{method:'POST',headers:{'Content-Type':'application/json','Content-Length':'1'},body:JSON.stringify({x:'x'.repeat(16384)})});
  await assert.rejects(v.body(request),{code:'FILE_TOO_LARGE'});
  await assert.rejects(v.body(new Request('http://localhost',{method:'POST',headers:{'Content-Type':'application/json'},body:Buffer.from([255])})),{code:'INVALID_REQUEST'});
});
test('Orientation/crop normalization strips metadata and preserves character alpha/aspect',async()=>{
  const jpeg=await sharp({create:{width:40,height:80,channels:3,background:'red'}}).jpeg().withMetadata({orientation:6}).toBuffer();
  const avatar=await normalizeImage(jpeg,'avatar','image/jpeg',crop({left:0,top:0,width:40,height:40}));
  const meta=await sharp(avatar.buffer).metadata();assert.equal(meta.width,512);assert.equal(meta.height,512);assert.equal(meta.orientation,undefined);assert.equal(meta.exif,undefined);
  const png=await sharp({create:{width:2000,height:1000,channels:4,background:{r:0,g:0,b:255,alpha:0.5}}}).png().toBuffer();
  const character=await normalizeImage(png,'character','image/png',null);assert.equal(character.width,1600);assert.equal(character.height,800);assert.equal((await sharp(character.buffer).metadata()).hasAlpha,true);
  assert.throws(()=>crop({left:0,top:0,width:10,height:5}));assert.throws(()=>crop({left:-1,top:0,width:10,height:10}));
});
test('Decoded pixel ceiling and animated PNG/WebP containers are rejected',async()=>{
  const png=await sharp({create:{width:6400,height:6400,channels:3,background:'black'}}).png().toBuffer();
  await assert.rejects(normalizeImage(png,'avatar','image/png',null),{code:'IMAGE_INVALID'});
  const small=await sharp({create:{width:8,height:8,channels:3,background:'red'}}).png().toBuffer();
  // Synthetic APNG animation-control chunk before IHDR. Rejected before decoding.
  const apng=Buffer.concat([small.subarray(0,8),Buffer.from([0,0,0,8]),Buffer.from('acTL'),Buffer.alloc(12),small.subarray(8)]);
  await assert.rejects(normalizeImage(apng,'avatar','image/png',null),{code:'IMAGE_INVALID'});
  const raw=Buffer.alloc(2*8*8*4,255);raw.fill(0,8*8*4);
  const animated=await sharp(raw,{raw:{width:8,height:16,channels:4,pageHeight:8}}).webp({loop:0,delay:[100,100]}).toBuffer();
  assert.equal((await sharp(animated,{animated:true}).metadata()).pages,2);
  await assert.rejects(normalizeImage(animated,'avatar','image/webp',null),{code:'IMAGE_INVALID'});
});
