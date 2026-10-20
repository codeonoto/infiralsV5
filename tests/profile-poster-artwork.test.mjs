import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {posterArtworkURL,publicPosterArtwork} from '../src/lib/member-profile/poster-artwork.mjs';
const allowed='https://cdn2.steamgriddb.com/icon/abc123.png';
test('artwork proxy accepts fixed public raster hosts and rejects alternate protocols, ports, credentials, redirects and arbitrary hosts',async()=>{
 assert.equal(posterArtworkURL(allowed),allowed);
 for(const u of ['http://cdn2.steamgriddb.com/icon/abc.png','https://cdn2.steamgriddb.com:444/icon/abc.png','https://user@cdn2.steamgriddb.com/icon/abc.png','https://cdn2.steamgriddb.com.evil.test/icon/abc.png','https://127.0.0.1/a.png','https://cdn2.steamgriddb.com/icon/abc.svg',allowed+'?redirect=1',allowed+'#x'])assert.equal(posterArtworkURL(u),null);
 let called=false;await assert.rejects(()=>publicPosterArtwork('https://localhost/a.png',()=>{called=true;}),/NOT_ALLOWED/);assert.equal(called,false);
 await assert.rejects(()=>publicPosterArtwork(allowed,async(url,options)=>{assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');return new Response(null,{status:302});}),/UNAVAILABLE/);
});
test('artwork normalizes bounded raster bytes to a PNG and rejects oversized or non-image responses',async()=>{
 const png=await sharp({create:{width:12,height:8,channels:4,background:'#f0c'}}).png().toBuffer();
 const result=await publicPosterArtwork(allowed,async()=>new Response(png,{headers:{'Content-Type':'image/png'}}));assert.equal((await sharp(result).metadata()).format,'png');
 for(const headers of [{'Content-Type':'text/html'},{'Content-Type':'image/png','Content-Length':String(6*1024*1024)}])await assert.rejects(()=>publicPosterArtwork(allowed,async()=>new Response(png,{headers})));
 await assert.rejects(()=>publicPosterArtwork(allowed,async()=>new Response(new Uint8Array(5*1024*1024+1),{headers:{'Content-Type':'image/png'}})),/TOO_LARGE/);
});
