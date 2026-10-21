import test from 'node:test';
import assert from 'node:assert/strict';
import {withPublicGameDetails} from '../src/lib/member-profile/public-game-details.mjs';
import {createGameSearch} from '../src/lib/member-profile/game-search-service.mjs';
import {hasLibraryGame} from '../src/lib/member-profile/game-catalog.mjs';

test('unavailable visitors do not read game details',async()=>{
 const db={query:async()=>{throw Error('Unexpected private read');}};
 assert.equal(await withPublicGameDetails(db,null,'owner'),null);
 const empty={favourites:[],gameActivities:{available:false}};
 assert.equal(await withPublicGameDetails(db,empty,'owner'),empty);
});
test('public game enrichment returns ranks and artwork without leaking owner or library fields',async()=>{
 const record={gameId:'mobile-bgmi',title:'Battlegrounds Mobile India',category:'FPS',hours:1000,completion:null};
 const dto={username:'member',favourites:[{...record,rank:'',source:'self-reported'}],gameActivities:{available:true,records:[record]}};
 const db={query:async(sql,args)=>{assert.ok(sql.startsWith('select '));assert.deepEqual(args,['owner',['mobile-bgmi']]);return {rows:[{gameId:'mobile-bgmi',rank:'Ace Master',owner_id:'PRIVATE_OWNER',gamertag:'PRIVATE_TAG',metadata:{icon:'/assets/profile-design/games/test.png',art:'https://cdn.cloudflare.steamstatic.com/steam/apps/123/header.jpg',providerToken:'PRIVATE_TOKEN',email:'PRIVATE_EMAIL',rankSystem:'steam-unranked'}}]};}};
 const result=await withPublicGameDetails(db,dto,'owner');
 assert.equal(result.gameActivities.records[0].rank,'Ace Master');
 assert.equal(result.gameActivities.records[0].rankSystem,'pubg-mobile');
 assert.equal(result.gameActivities.records[0].mobile,true);
 assert.ok(result.gameActivities.records[0].icon.startsWith('/assets/'));
 assert.equal(result.favourites[0].rank,'Ace Master');
 assert.ok(!JSON.stringify(result).includes('PRIVATE'));
 assert.deepEqual(Object.keys(result.gameActivities.records[0]).sort(),['art','categories','category','completion','favorite','gameId','hours','icon','mobile','rank','rankSystem','title']);
 assert.equal(dto.gameActivities.records[0].rank,undefined);
});

test('public library favorites remain independent of the featured profile selection',async()=>{
 const game=id=>({gameId:id,title:id,category:'RPG',hours:10,completion:30});
 const featured=game('featured'),libraryFavorite=game('library-favorite');
 const db={query:async(sql,args)=>{
  assert.ok(sql.includes('l.favorite'));assert.deepEqual(args,['owner',['featured','library-favorite']]);
  return {rows:[{gameId:'featured',favorite:false,metadata:{}},{gameId:'library-favorite',favorite:true,metadata:{}}]};
 }};
 const result=await withPublicGameDetails(db,{favourites:[featured],gameActivities:{available:true,records:[featured,libraryFavorite]}},'owner');
 assert.equal(result.favourites[0].favorite,false);
 assert.deepEqual(result.gameActivities.records.filter(record=>record.favorite).map(record=>record.gameId),['library-favorite']);
});
test('public artwork excludes external tracking URLs and unsafe local paths',async()=>{
 const record={gameId:'unknown',title:'Unknown game',category:'RPG',hours:1,completion:2};
 const result=await withPublicGameDetails({query:async()=>({rows:[{gameId:'unknown',rank:'',metadata:{icon:'https://tracker.example/private.png',art:'/assets/../private'}}]})},{favourites:[],gameActivities:{available:true,records:[record]}},'owner');
 assert.equal(result.gameActivities.records[0].icon,undefined);assert.equal(result.gameActivities.records[0].art,undefined);
});
test('Minecraft Pocket Edition is discoverable as a separate mobile library entry',async()=>{
 const search=createGameSearch({fetcher:async()=>{throw Error('offline');}});
 for(const query of ['','mcpe','minecraft pe']){
 const response=await search(query,'all','mobile');assert.equal(response.status,200);
 const {games}=await response.json();const pocket=games.find(game=>game.id==='mobile-minecraft-pocket');
 assert.ok(pocket);assert.equal(pocket.mobile,true);assert.match(pocket.icon,/minecraft/);
 assert.equal(hasLibraryGame(pocket,[{gameId:'minecraft',game:{id:'minecraft',name:'Minecraft'}}]),false);
 }
});

test('public display respects per-member placement and explicit PC override for mobile titles',async()=>{
 const record={gameId:'mobile-bgmi',title:'Battlegrounds Mobile India',category:'FPS',hours:10,completion:70};
 const db={query:async()=>({rows:[{gameId:record.gameId,rank:'',libraryGroup:'story',platform:'pc',metadata:{id:record.gameId,mobile:true}}]})};
 const result=await withPublicGameDetails(db,{favourites:[],gameActivities:{available:true,records:[record]}},'owner');
 assert.equal(result.gameActivities.records[0].libraryGroup,'story');
 assert.equal(result.gameActivities.records[0].mobile,false);
 assert.equal(result.gameActivities.records[0].platformOverride,'pc');
});
