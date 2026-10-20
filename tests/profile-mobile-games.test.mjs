import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameSearch} from '../src/lib/member-profile/game-search-service.mjs';
import {rawgGame} from '../src/lib/member-profile/game-catalog.mjs';
import {isMobileGame} from '../src/lib/member-profile/mobile-games.mjs';
test('mobile titles and abbreviations survive provider outages and remain savable metadata',async()=>{
 const search=createGameSearch({fetcher:async()=>{throw Error('offline');}});
 for(const query of ['bgmi','codm','pubg mobile','clash of clans','mlbb']){
 const response=await search(query);assert.equal(response.status,200);
 const {games}=await response.json();assert.ok(games.some(game=>isMobileGame(game)),query);
 assert.ok(games.some(game=>game.provider==='manual'&&game.id.startsWith('mobile-')),query);
 }
});
test('provider mobile platform metadata is retained without flagging PC-only games',()=>{
 const game={id:123,name:'A new game',genres:[],platforms:[{platform:{slug:'android'}}]};
 assert.equal(isMobileGame(rawgGame(game)),true);
 assert.equal(isMobileGame(rawgGame({...game,platforms:[{platform:{slug:'pc'}}]})),false);
});
