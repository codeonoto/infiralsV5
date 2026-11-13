import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s.startsWith('@/'))return next(new URL('../src/'+s.slice(2)+'.ts',import.meta.url).href,c);return next(s,c);}});
const {eventLogoArtwork}=await import('../src/lib/esports/event-logo.ts');
const {esportsSearchEntries,searchEsports}=await import('../src/lib/esports/search.ts');
const variants={light:'/saved/light.png',dark:'/saved/dark.png'};
const empty=()=>({events:[],archive:[],standings:[]});
const schedule=()=>({id:'pmgc-2026',game:'pubgm',name:'PUBG Mobile Global Championship 2026',status:'Upcoming',dates:'November–December 2026',logoSrc:variants.light,logoVariants:variants,sources:[]});
test('saved event logo variants take priority over generic and legacy art',()=>{
 const logo=eventLogoArtwork({game:'bgmi',slug:'bmsd-2026',logoSrc:'/old/generic.png',logoVariants:variants});assert.equal(logo.logoSrc,variants.light);assert.deepEqual(logo.logoVariants,variants);assert.equal(logo.logoBackground,'transparent');
 assert.equal(eventLogoArtwork({game:'bgmi',slug:'bmsd-2026'}).logoSrc,'/dev/esports-artwork/bmsd-2026--tournament-logo');
 assert.equal(eventLogoArtwork({game:'ffmax',id:'unknown'}).logoSrc,'/assets/esports/games/free-fire.webp');
});
test('scheduled search results retain uploaded theme variants and canonical event routes',()=>{
 const data={...empty(),scheduledEvents:[schedule()]};const result=searchEsports(data,'PMGC 2026');assert.equal(result.length,1);assert.deepEqual(result[0].logoVariants,variants);assert.equal(result[0].href,'/esports/pubg-mobile/events/pmgc-2026');
 assert.equal(searchEsports(data,'2026 pmgc')[0].href,result[0].href);assert.equal(searchEsports(data,'PMGC-2026')[0].href,result[0].href);assert.equal(searchEsports(data,'!!!').length,0);
});
test('scheduled detail entry wins over duplicate fixture previews',()=>{
 const event=schedule(),data={...empty(),scheduledEvents:[event,event],events:[{...event,stage:'Preview'}]};const entries=esportsSearchEntries(data).filter(row=>row.kind==='event');assert.equal(entries.length,1);assert.equal(entries[0].href,'/esports/pubg-mobile/events/pmgc-2026');
});
test('completed search uses published event art and keeps winner thumbnail separate',()=>{
 const event={...schedule(),game:'bgmi',id:'bmsd-2026',slug:'bmsd-2026',startsOn:'2026-09-22',endsOn:'2026-10-18',bannerSrc:'/winner.webp',podium:[{rank:1,teamId:'soul'}],checkpoint:{teams:[{id:'soul',team:'SouL',rank:1}]}};
 const entries=searchEsports({...empty(),completedEvents:[event]},'bmsd 2026');assert.equal(entries.length,1);assert.deepEqual(entries[0].logoVariants,variants);assert.equal(entries[0].winnerPhotoSrc,'/winner.webp');assert.equal(entries[0].winnerName,'SouL');
});

test('published all-game records use canonical routes and retain their real coverage label',()=>{
 const record={id:'codm-worlds-2026',game:'codm',published:{id:'codm-worlds-2026',game:'codm',name:'World Championship 2026',startsOn:'2026-11-01',endsOn:null,coverage:'calendar',status:'unverified'}};
 const result=searchEsports({...empty(),competitions:[record]},'codm championship');assert.equal(result.length,1);assert.equal(result[0].href,'/esports/call-of-duty-mobile/events/codm-worlds-2026');assert.equal(result[0].tags[0].label,'Calendar');assert.equal(result[0].detail,'2026-11-01');
});
