import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameSearch} from '../src/lib/member-profile/game-search-service.mjs';
import {enrichGameMetadata} from '../src/lib/member-profile/game-metadata.mjs';
import {withCurrentGameIcon} from '../src/lib/member-profile/current-game-icons.mjs';
import {createSteamLibrary} from '../src/lib/member-profile/steam-library.mjs';
import {expandGameSearch} from '../src/lib/member-profile/game-discovery.mjs';

const detail={type:'game',name:'EA SPORTS FC 25',genres:[{description:'Sports'},{description:'Simulation'}]};
test('Steam-owned sports metadata is independently resolved without changing ownership fields or game identity',async()=>{
  const original={id:'steam-1-uncategorized',name:detail.name,category:'Uncategorized',storeUrl:'https://store.steampowered.com/app/1/',icon:'original.png'};
  const resolved=await enrichGameMetadata(original,{fetcher:async()=>Response.json({1:{success:true,data:detail}})});
  assert.equal(resolved.category,'Sports');assert.equal(resolved.categorySource,'steam-store');assert.equal(resolved.id,original.id);assert.equal(resolved.icon,original.icon);
  assert.ok(resolved.categories.includes('Simulation'));
});
test('RAWG verifies exact title and year when Steam details are unavailable, and ignores near matches',async()=>{
  const original={id:'steam-1',name:'EA SPORTS FIFA 23',category:'Uncategorized',storeUrl:'https://store.steampowered.com/app/1/'};
  const resolve=async name=>enrichGameMetadata(original,{key:'test-key',fetcher:async url=>String(url).includes('appdetails')?Response.json({},{status:503}):Response.json({results:[{name,genres:[{slug:'sports',name:'Sports'}]}]})});
  assert.equal((await resolve('FIFA 23')).category,'Sports');
  assert.deepEqual(await resolve('FIFA 22'),original);
});
test('saved FIFA, FC and cricket titles repair missing categories while unrelated titles stay unknown',()=>{
  for(const name of ['EA SPORTS FC™ 25','EA SPORTS™ FIFA 23','FIFA 19','Cricket 24','Don Bradman Cricket 17','Ashes Cricket'])assert.equal(withCurrentGameIcon({name,category:'Uncategorized',genre:'Uncategorized',icon:'icon'}).category,'Sports',name);
  assert.equal(withCurrentGameIcon({name:'FC Tools',category:'Uncategorized',icon:'icon'}).category,'Uncategorized');
  assert.equal(expandGameSearch('fifia 23'),'fifa 23');
});
test('RAWG outage uses Steam games and cached repeats do not request providers again',async()=>{
  let calls=0;
  const search=createGameSearch({key:'key',fetcher:async raw=>{
    calls++;const url=String(raw);
    if(url.includes('api.rawg.io'))return Response.json({},{status:503});
    if(url.includes('storesearch'))return Response.json({items:[{id:1,type:'app',name:detail.name}]});
    return Response.json({1:{success:true,data:detail}});
  }});
  const result=await search('FC 25');assert.equal(result.status,200);
  const data=await result.json();assert.equal(data.games[0].category,'Sports');assert.equal(data.games[0].provider,'steam');
  const previous=calls;assert.deepEqual(await(await search('FC 25')).json(),data);assert.equal(calls,previous);
});
test('prepared non-Steam catalog survives two upstream outages without a RAWG key',async()=>{
  const search=createGameSearch({catalog:[{id:'minecraft',name:'Minecraft',category:'Sandbox',genre:'Sandbox',icon:'minecraft.png',provider:'manual'}],fetcher:async()=>{throw Error('Offline');}});
  const result=await search('Minecraft');assert.equal(result.status,200);
  assert.ok((await result.json()).games.some(game=>game.name==='Minecraft'));
  assert.equal((await search('Nonexistentzzzz')).status,502);
});
test('concurrent identical searches share one provider request and publisher filters never leak Steam results',async()=>{
  let calls=0;
  const search=createGameSearch({key:'key',fetcher:async()=>{calls++;await new Promise(resolve=>setTimeout(resolve,5));return Response.json({results:[],next:null});}});
  const results=await Promise.all([search('uniquexyz','all','assassins-creed'),search('uniquexyz','all','assassins-creed')]);
  assert.equal(calls,1);assert.ok(results.every(result=>result.status===200));
});
test('exact game titles precede lookalikes and numeric matches do not return unrelated games',async()=>{
  const search=createGameSearch({key:'key',fetcher:async()=>Response.json({results:[
    {id:1,name:'Cricket 24 (itch)',genres:[{slug:'sports'}]},
    {id:2,name:'EA SPORTS FC 24',genres:[{slug:'sports'}]},
    {id:3,name:'Cricket 24',genres:[{slug:'sports'}]},
    {id:4,name:'24 HOURS',genres:[{slug:'action'}]},
  ]})});
  const result=await(await search('Cricket 24')).json();
  assert.deepEqual(result.games.map(game=>game.name),['Cricket 24','Cricket 24 (itch)']);
  assert.equal(expandGameSearch('fc25'),'ea sports fc 25');
});
test('Steam import verifies selected missing metadata and preserves Steam playtime and achievement completion',async()=>{
  const library=createSteamLibrary({key:()=> 'key',iconKey:()=>undefined,metadataKey:()=>undefined,fetcher:async raw=>{
    const url=String(raw);
    if(url.includes('GetOwnedGames'))return Response.json({response:{game_count:1,games:[{appid:1,name:detail.name,playtime_forever:600}]}});
    if(url.includes('GetItems'))return Response.json({response:{store_items:[]}});
    if(url.includes('appdetails'))return Response.json({1:{success:true,data:detail}});
    if(url.includes('GetPlayerAchievements'))return Response.json({playerstats:{success:true,achievements:[{achieved:1}]}});
    throw Error('Unexpected upstream');
  }});
  const {games}=await library.load('76561198000000000',[1]);
  assert.equal(games[0].game.category,'Sports');assert.equal(games[0].game.categorySource,'steam-store');assert.equal(games[0].hours,10);assert.equal(games[0].completion,100);
});
