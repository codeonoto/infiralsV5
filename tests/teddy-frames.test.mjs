import {test} from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {TeddyFrames,TEDDY_LAST_FRAME} from '../src/lib/teddy-frames.ts';
globalThis.createImageBitmap ??= () => { throw Error('Mock the browser decoder in this Node test'); };

test('both supplied videos have complete opaque desktop and mobile sequences',async()=>{
 for(const theme of ['light','dark']){
  const root=`public/assets/landing/teddy-sequence/${theme==='dark'?'dark-flow':'light'}`;
  const manifest=JSON.parse(await readFile(`${root}/manifest.json`,'utf8'));
  assert.equal(manifest.frames,TEDDY_LAST_FRAME+1);
  if(theme==='dark')assert.equal(manifest.sourceFrames,94,'Approved Flow edit maps all native frames onto shared scrub progress');
  for(let i=0;i<=TEDDY_LAST_FRAME;i++)for(const size of ['','-small'])await access(`${root}/${String(i).padStart(3,'0')}${size}.webp`);
  for(const i of [0,48,96]){
   const meta=await sharp(`${root}/${String(i).padStart(3,'0')}.webp`).metadata();
   assert.equal(meta.hasAlpha,false,'No cutout or alpha matte should ship');
  }
 }
});

test('scrubbing retains a bounded bitmap cache and uses the chosen theme/size',async t=>{
 let opened=0,closed=0,max=0;
 const urls=[];
 t.mock.method(globalThis,'fetch',async url=>{urls.push(url);return {ok:true,blob:async()=>new Blob()};});
 t.mock.method(globalThis,'createImageBitmap',async()=>{opened++;max=Math.max(max,opened-closed);return {close(){closed++;}};});
 const frames=new TeddyFrames(true,'dark');
 for(let i=0;i<=TEDDY_LAST_FRAME;i++)await frames.load(i);
 assert.equal(frames.nearest(96).index,96);
 assert.ok(max<=21,'A long scrub must not retain every decoded frame');
 assert.equal(opened-closed,20);
 assert.ok(urls.every(url=>url.includes('/dark-flow/')&&url.endsWith('-small.webp')));
 frames.dispose();
 assert.equal(opened,closed);
});

test('unmount closes a decode that finishes late',async t=>{
 let resolveDecode,closed=0;
 t.mock.method(globalThis,'fetch',async()=>({ok:true,blob:async()=>new Blob()}));
 t.mock.method(globalThis,'createImageBitmap',()=>new Promise(resolve=>{resolveDecode=resolve;}));
 const frames=new TeddyFrames(false,'light');
 const pending=frames.load(0);
 while(!resolveDecode)await new Promise(resolve=>setImmediate(resolve));
 frames.dispose();
 resolveDecode({close(){closed++;}});
 await pending;
 assert.equal(closed,1);
 assert.equal(frames.nearest(0),null);
});
