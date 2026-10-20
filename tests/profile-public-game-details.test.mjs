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
 assert.deepEqual(Object.keys(result.gameActivities.records[0]).sort(),['art','categories','category','completion','gameId','hours','icon','mobile','rank','rankSystem','title']);
 assert.equal(dto.gameActivities.records[0].rank,undefined);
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
