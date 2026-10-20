import test from 'node:test';
import assert from 'node:assert/strict';
import awards from '../src/content/profile-game-awards.json' with {type:'json'};
import discovery from '../src/content/profile-discovery-catalog.json' with {type:'json'};
import {gameCollections} from '../src/lib/member-profile/game-discovery.mjs';
import {createGameSearch} from '../src/lib/member-profile/game-search-service.mjs';
import {gameCategory} from '../src/lib/member-profile/game-catalog.mjs';
import {enrichGameMetadata} from '../src/lib/member-profile/game-metadata.mjs';
import {withCurrentGameIcon} from '../src/lib/member-profile/current-game-icons.mjs';
import {mobileGames} from '../src/lib/member-profile/mobile-games.mjs';

test('every expanded collection opens with a prepared real catalog',()=>{
 assert.ok(gameCollections.filter(item=>item.kind==='series').length>=18);
 assert.ok(gameCollections.filter(item=>item.kind==='publisher').length>=13);
 for(const item of gameCollections)assert.ok(item.kind==='mobile'?mobileGames.length:discovery.snapshots[item.id]?.games.length,item.id);
});
test('GOTY covers every year through 2010 with the recorded winner and nominees, no invented runner-up or 2026 winner',async()=>{
 assert.deepEqual(awards.map(award=>award.year),Array.from({length:17},(_,index)=>2026-index));
 const search=createGameSearch({fetcher:async()=>{throw Error('Award catalogs must be prepared');}});
 for(const award of awards){
  if(award.status==='pending'){assert.equal(award.year,2026);assert.equal(award.winner,null);assert.deepEqual(award.nominees,[]);continue;}
  const result=await(await search('','all',`goty-${award.year}`)).json();
  assert.equal(result.games.length,award.nominees.length,`Complete nominees for ${award.year}`);assert.equal(result.games.filter(game=>game.awardResult==='Winner').length,1);
  assert.deepEqual(result.games.map(game=>game.awardTitle).sort(),[...award.nominees].sort());
  assert.equal(result.games.find(game=>game.awardResult==='Winner').awardTitle,award.winner);
  assert.ok(result.games.every(game=>['Winner','Nominee'].includes(game.awardResult)));
 }
 assert.ok(discovery.snapshots['goty-2025'].games.some(game=>game.id==='rawg-891238'&&game.awardTitle==='Hades II'));
 assert.ok(discovery.snapshots['goty-2022'].games.some(game=>game.id==='rawg-494384'));
 assert.ok(discovery.snapshots['goty-2023'].games.some(game=>game.id==='rawg-795632'));
});
test('new provider genres survive normalization, software receives Utilities, and Cricket titles allow subtitles',async()=>{
 assert.equal(gameCategory({genres:[{name:'Point & Click'}]}),'Point & Click');
 const resolved=await enrichGameMetadata({id:'steam-1812620-others',name:'DSX',category:'Uncategorized'},{fetcher:async()=>Response.json({'1812620':{success:true,data:{type:'software',genres:[{id:'57',description:'Utilities'}]}}})});
 assert.equal(resolved.category,'Utilities');
 assert.equal(withCurrentGameIcon({id:'cricket',name:'Cricket 26 - The Official Game of the Ashes',category:'Others',genre:'Others'}).category,'Sports');
});
