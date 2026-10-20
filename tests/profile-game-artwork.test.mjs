import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveGameArtwork} from '../src/lib/member-profile/game-artwork.mjs';
import {gameSuggestions} from '../src/lib/member-profile/game-suggestions.mjs';
import {createPopularGames} from '../src/lib/member-profile/popular-games.mjs';
import {ProfileApi} from '../src/lib/member-profile/api.mjs';

test('exact square game covers replace missing icons without choosing a sequel or wide banner',async()=>{
 const icon=await resolveGameArtwork({name:'Artwork Test Unique'},{key:'key',fetcher:async raw=>{
   const url=String(raw);
   if(url.includes('search/autocomplete'))return Response.json({data:[{id:1,name:'Artwork Test Unique'}]});
   if(url.includes('/icons/'))return Response.json({data:[]});
   return Response.json({data:[{id:5,width:600,height:900,url:'https://cdn2.steamgriddb.com/grid/wide.png'},{id:3,width:512,height:512,url:'https://cdn2.steamgriddb.com/grid/square.png'}]});
 }});
 assert.equal(icon,'https://cdn2.steamgriddb.com/grid/square.png');
});
test('suggestions include matching remote titles, series and abbreviations without duplicates',()=>{
 const games=[{name:'Uncharted 4: A Thief’s End',icon:'icon'},{name:'Uncharted 2: Among Thieves'},{name:'Uncharted 2: Among Thieves'}];
 const suggestions=gameSuggestions('unch',games);
 assert.ok(suggestions.length>=2&&suggestions.length<=7);assert.equal(new Set(suggestions.map(game=>game.name)).size,suggestions.length);assert.ok(suggestions.every(game=>/^uncharted/i.test(game.name)));
 assert.ok(gameSuggestions('gta').some(game=>game.name.startsWith('Grand Theft Auto')));
 assert.deepEqual(gameSuggestions(''),[]);
});
test('popular chart preserves official rank order and excludes software even when Steam calls it a game',async()=>{
 const popular=createPopularGames({useSnapshot:false,fetcher:async raw=>{
   const url=String(raw);
   if(url.includes('ISteamChartsService'))return Response.json({response:{ranks:[{appid:1,rank:1},{appid:2,rank:2},{appid:3,rank:3}]}});
   if(url.includes('GetItems'))return Response.json({response:{store_items:[]}});
   const id=new URL(url).searchParams.get('appids');
   return Response.json({[id]:{success:true,data:{type:'game',name:`Game ${id}`,genres:[{id:id==='2'?'57':'1',description:id==='2'?'Utilities':'Action'}]}}});
 }});
 const result=await popular();assert.deepEqual(result.games.map(game=>game.name),['Game 1','Game 3']);assert.equal(result.rankingSource,'steam-most-played');
});
test('authenticated artwork accepts stored metadata only and persists resolved images',async()=>{
 const writes=[];const game={id:'rawg-1',name:'Stored game'};
 const repository={transaction:async(_subject,_role,fn)=>fn({query:async(sql,args)=>{writes.push({sql,args});return {rows:sql.startsWith('select game_id')?[{game_id:game.id,metadata:game}]:[]};}}),member:async()=>{},admit:async()=>{}};
 const api=new ProfileApi(repository,null,{enabled:true,origin:'http://localhost:3001',authURL:'http://localhost:3001',anonKey:'test',gameArtwork:async games=>{assert.equal(games[0].name,'Stored game');return [{id:game.id,icon:'https://cdn2.steamgriddb.com/icon/test.png'}];}});
 api.subject=async()=> 'owner';
 const request=input=>api.handle(new Request('http://localhost:3001/api/member-profile/game-artwork',{method:'POST',headers:{origin:'http://localhost:3001','content-type':'application/json'},body:JSON.stringify(input)}),'game-artwork');
 assert.equal((await request({gameIds:[game.id]})).status,200);
 assert.ok(writes.some(item=>item.sql.startsWith('update member_profile.catalog')));
 assert.equal((await request({gameIds:[game.id],name:'forged'})).status,400);
});
