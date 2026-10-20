import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import {defaultProfileAvatar,profileAvatarBlocks} from '../src/lib/profile-avatar.mjs';

test('default avatars are deterministic across refreshes and account renames when seeded by account ID',()=>{
 const id='10000000-0000-4000-8000-000000000001';
 const first=defaultProfileAvatar(id);
 for(let i=0;i<20;i++)assert.equal(defaultProfileAvatar(id),first);
 assert.equal(defaultProfileAvatar(id.toUpperCase()),first);
 assert.match(first,/^\/assets\/accounts\/block-avatars\/[a-z_]+\.png$/);
 const choices=new Set(Array.from({length:1000},(_,i)=>defaultProfileAvatar('account-'+i)));
 assert.equal(choices.size,profileAvatarBlocks.length);
});

test('all permanent default avatar assets exist with matching contrasting block backgrounds',async()=>{
 const manifest=JSON.parse(await fs.readFile('assets/accounts/block-avatars/manifest.json','utf8'));
 assert.deepEqual(manifest.entries.map(entry=>entry.id),[...profileAvatarBlocks]);
 for(const entry of manifest.entries){
  const {data,info}=await sharp(await fs.readFile(entry.output)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,128);assert.equal(info.height,128);
  const rgb=entry.background.match(/[0-9a-f]{2}/g).map(hex=>parseInt(hex,16));
  assert.deepEqual([...data.subarray(0,3)],rgb);
  assert.notEqual(entry.background,entry.dominant);
  assert.notDeepEqual([...data.subarray((64*128+64)*4,(64*128+64)*4+3)],rgb);
 }
});
