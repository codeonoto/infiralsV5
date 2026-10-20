import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createSteamLibrary,steamGame,steamCompletion} from '../src/lib/member-profile/steam-library.mjs';
import {hasLibraryGame} from '../src/lib/member-profile/game-catalog.mjs';
import {steamIdentity,steamImportRequest} from '../src/lib/member-profile/steam-import.mjs';
import {steamImportState} from '../src/lib/member-profile/steam-import-state.mjs';
import {withCurrentGameIcon} from '../src/lib/member-profile/current-game-icons.mjs';
const id='76561198000000000';
const owned={appid:123,name:'Test game',playtime_forever:125,img_icon_url:'a'.repeat(40)};
const profile={gamingLinks:[{provider:'steam',handle:'Player',url:`https://steamcommunity.com/profiles/${id}`}]};
const proof={url:profile.gamingLinks[0].url,label:'Player',profile};
test('manual edits retain Steam import eligibility without treating edited numbers as verified Steam stats',()=>{
  const imported={steam_id:id,hours:12,completion:100,unlocked:5,total:5,completion_status:'available',imported_at:'2026-10-16'};
  const connections=[{provider:'steam',verifiedAt:'2026-10-16',url:proof.url,label:proof.label}];
  const record={provider:'steam',hours:20,completion:80,rank:''};
  const manual=steamImportState(record,imported,connections,profile);
  assert.deepEqual(manual,{steamImportAvailable:true});
  assert.equal(manual.source,undefined);
  const synced=steamImportState({...record,hours:12,completion:100},imported,connections,profile);
  assert.equal(synced.steamImportAvailable,true);assert.equal(synced.source,'steam');assert.equal(synced.mode,'linked');
  assert.equal(JSON.stringify(synced).includes(id),false);
  assert.deepEqual(steamImportState(record,imported,[],profile),{});
  assert.deepEqual(steamImportState(record,imported,connections,{gamingLinks:[]}),{});
});
test('current official icon overrides stay attached to the correct game edition',()=>{
  for(const appid of [578080,1623730,714010,1938090]) {
    const game=withCurrentGameIcon({name:'Steam title',icon:'https://cdn2.steamgriddb.com/icon/old.png',storeUrl:`https://store.steampowered.com/app/${appid}/`});
    assert.match(game.icon,new RegExp(`current-${appid}-[a-f0-9]+\\.png$`));
    assert.equal(game.iconTone,appid===1938090?'dark':undefined);
  }
  assert.match(withCurrentGameIcon({name:'Palworld',icon:'old',storeUrl:'https://rawg.io/games/123'}).icon,/current-1623730-/);
  assert.equal(withCurrentGameIcon({name:'Call of Duty',icon:'original-2003',storeUrl:'https://store.steampowered.com/app/2620/'}).icon,'original-2003');
});
function loader(achievements=[{achieved:1},{achieved:0},{achieved:1}]) {
  return createSteamLibrary({key:()=> 'server-secret',fetcher:async raw=>{
    const url=new URL(raw);
    if(url.pathname.includes('GetOwnedGames')) {
      assert.equal(url.searchParams.get('key'),'server-secret');
      const input=JSON.parse(url.searchParams.get('input_json'));
      if(input.appids_filter)assert.ok(Array.isArray(input.appids_filter));
      return Response.json({response:{game_count:2,games:[owned,{...owned,appid:456,playtime_forever:0}]}});
    }
    if(url.pathname.includes('GetItems'))return Response.json({response:{store_items:[]}});
    return Response.json({playerstats:{success:Boolean(achievements),achievements}});
  }});
}
test('preview imports only played games and commit derives hours and achievement completion from Steam',async()=>{
  assert.equal((await loader().load(id)).games.length,1);
  const result=await loader().load(id,[123]);
  assert.equal(result.games[0].hours,2.08);assert.equal(result.games[0].completion,67);
  assert.equal(result.games[0].unlocked,2);assert.equal(result.games[0].total,3);
  assert.equal((await loader(null).load(id,[123])).games[0].completion,null);
  await assert.rejects(loader().load(id,[999]),{code:'FORBIDDEN'});
});
test('private libraries and missing configuration produce actionable errors',async()=>{
  await assert.rejects(createSteamLibrary({key:()=>undefined}).load(id),{code:'STEAM_NOT_CONFIGURED'});
  await assert.rejects(createSteamLibrary({key:()=> 'secret',fetcher:async()=>Response.json({response:{}})}).load(id),{code:'STEAM_LIBRARY_PRIVATE'});
});

test('selected Steam imports keep the full quality PNG icon URL without converting transparency',async()=>{
  let artworkRequests=0;
  const library=createSteamLibrary({key:()=> 'key',iconKey:()=> 'artwork-key',fetcher:async raw=>{
    const url=String(raw);
    if(url.includes('GetOwnedGames'))return Response.json({response:{game_count:1,games:[owned]}});
    if(url.includes('GetItems'))return Response.json({response:{store_items:[]}});
    if(url.includes('steamgriddb.com')) {
      artworkRequests++;
      return Response.json({data:url.includes('/search/')?[{id:1,name:owned.name}]:[{url:'https://cdn2.steamgriddb.com/icon/native.png',width:512,height:512}]});
    }
    return Response.json({playerstats:{success:true,achievements:[{achieved:1}]}});
  }});
  await library.load(id);
  assert.equal(artworkRequests,0);
  const result=await library.load(id,[owned.appid]);
  assert.equal(result.games[0].game.icon,'https://cdn2.steamgriddb.com/icon/native.png');
  assert.equal(result.games[0].completion,100);
});
test('private achievements stay unavailable, while genuinely zero unlocked achievements show 0%',async()=>{
  assert.deepEqual(steamCompletion({success:true,achievements:[{achieved:0},{achieved:0}]}),{unlocked:0,total:2,completion:0,completionStatus:'available'});
  assert.equal(steamCompletion({success:false,error:'Profile is not public'}).completionStatus,'private');
  assert.equal(steamCompletion({success:false,error:'Requested app has no stats'}).completionStatus,'unsupported');
  const library=createSteamLibrary({key:()=> 'key',fetcher:async raw=>{
    const url=new URL(raw);
    if(url.pathname.includes('GetOwnedGames'))return Response.json({response:{game_count:1,games:[owned]}});
    if(url.pathname.includes('GetItems'))return Response.json({response:{store_items:[]}});
    return Response.json({playerstats:{success:false,error:'Profile is not public'}},{status:403});
  }});
  const result=(await library.load(id,[123])).games[0];
  assert.equal(result.completionStatus,'private');assert.equal(result.completion,null);assert.equal(result.hours,2.08);
});
test('already-added games match by Steam app, known IDs and normalized names',()=>{
  assert.equal(hasLibraryGame({id:'steam-123-fps',name:'Test game',storeUrl:'https://store.steampowered.com/app/123/'},[{gameId:'steam-123-others'}]),true);
  assert.equal(hasLibraryGame({id:'rawg-1',name:'Apex Legends',storeUrl:'https://rawg.io/games/1'},[{gameId:'apex'}],[{id:'apex',name:'Apex Legends™'}]),true);
  assert.equal(hasLibraryGame({id:'steam-124-fps',name:'Different game',storeUrl:'https://store.steampowered.com/app/124/'},[{gameId:'steam-123-others'}]),false);
});
test('Steam import preview excludes games already in the saved library',async()=>{
  const db={query:async()=>({rows:[proof]})};
  const r={member:async()=>{},transaction:async(_s,_role,fn)=>fn(db),admit:async()=>{},snapshot:async()=>({library:[{gameId:'steam-123-fps'}]})};
  const response=await steamImportRequest({repository:r,configuration:{steamLibrary:loader()}},request({}),'steam-import/preview','owner');
  assert.deepEqual((await response.json()).games,[]);
});
test('selected game preview returns Steam statistics without saving or hiding an existing game',async()=>{
  const db={query:async()=>({rows:[proof]})};
  const r={member:async()=>{},transaction:async(_s,_role,fn)=>fn(db),admit:async()=>{},
    snapshot:async()=>{throw Error('Selected preview must not modify or read the saved library');},
    mutation:async()=>{throw Error('Preview must never save');},apiReceipt:async()=>{throw Error('Preview must never create a save receipt');}};
  const response=await steamImportRequest({repository:r,configuration:{steamLibrary:loader()}},request({appids:[123]}),'steam-import/preview','owner');
  const result=await response.json();
  assert.equal(result.games[0].completion,67);assert.equal(result.games[0].hours,2.08);
  for(const appids of [[],[123,456],['123'],[0]])await assert.rejects(steamImportRequest({repository:r},request({appids}),'steam-import/preview','owner'));
});
test('FPS tags take priority and incompatible known entries receive a distinct catalog ID',()=>{
  const game=steamGame(owned,{tags:[{tagid:122},{tagid:1663}]},[{id:'known',name:'Test game',category:'RPG',storeUrl:'https://store.steampowered.com/app/123/'}]);
  assert.equal(game.category,'FPS');assert.equal(game.id,'steam-123-fps');assert.equal(game.legacyGameId,'known');
  assert.match(game.icon,/\/123\/a{40}\.jpg$/);
});
test('a verified proof must match the saved Steam connection; manual links do not qualify',async()=>{
  const r={member:async()=>{}};
  assert.equal(await steamIdentity(r,{query:async()=>({rows:[proof]})},'owner'),id);
  await assert.rejects(steamIdentity(r,{query:async()=>({rows:[]})},'owner'),{code:'STEAM_NOT_CONNECTED'});
  await assert.rejects(steamIdentity(r,{query:async()=>({rows:[{...proof,profile:{gamingLinks:[]}}]})},'owner'),{code:'STEAM_NOT_CONNECTED'});
});
function request(body) {return new Request('http://localhost:3001/api/member-profile/steam-import/commit',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});}
test('commit rejects client stats, forged Steam IDs and oversized selections before any import',async()=>{
  for(const body of [{appids:[123],expectedRevision:1,requestKey:randomUUID(),hours:999},{steamid:id},{appids:Array.from({length:11},(_,i)=>i+1),expectedRevision:1,requestKey:randomUUID()}]) {
    await assert.rejects(steamImportRequest({},request(body),'steam-import/commit','owner'));
  }
});
test('commit updates a matching manual record in place and persists only server-fetched evidence',async()=>{
  const recordId=randomUUID(),writes=[];
  const owner={exists:true,username:'Player',libraryRevision:1,library:[{id:recordId,gameId:'rawg-1',provider:'manual',gamertag:'',mode:'manual',status:'Played',hours:999,completion:100,rank:'',favorite:true,game:{name:'Test game'}}]};
  const db={query:async(sql,args)=>{if(sql.includes('identity_url'))return {rows:[proof]};writes.push({sql,args});return {rows:[]};}};
  const r={member:async()=>{},transaction:async(_s,_r,fn)=>fn(db),apiReceipt:async()=>null,admit:async()=>{},snapshot:async()=>owner,
    mutation:async(_subject,_name,args,_key,select)=>{
      const records=JSON.parse(args[0]);assert.equal(records.length,1);assert.equal(records[0].id,recordId);assert.equal(records[0].favorite,true);assert.equal(records[0].hours,999);assert.equal(records[0].completion,100);
      owner.library=records;return select(db);
    }};
  const response=await steamImportRequest({repository:r,configuration:{steamLibrary:loader()}},request({appids:[123],expectedRevision:1,requestKey:randomUUID()}),'steam-import/commit','owner');
  assert.equal(response.status,200);assert.equal(writes.filter(write=>write.sql.includes('steam_imports')).length,1);
  assert.deepEqual(writes.find(write=>write.sql.includes('steam_imports')).args.slice(2),[id,2.08,67,2,3,'available']);
});

for(const incoming of [null,0,40,100])test('refresh preserves manual completion against '+incoming+' and saves new hours',async()=>{
  const saved={id:randomUUID(),gameId:'saved-game',provider:'steam',gamertag:'Me',mode:'manual',status:'Played',hours:163,completion:80,rank:'',favorite:true,game:{name:'Test game',storeUrl:'https://store.steampowered.com/app/123/'}};
  const untouched={...saved,id:randomUUID(),gameId:'manual-mobile',provider:'manual',game:{name:'Mobile only'},hours:15};
  const owner={exists:true,username:'Player',libraryRevision:7,library:[saved,untouched]};let writes=0;
  const db={query:async sql=>({rows:sql.includes('identity_url')?[proof]:[]})};
  const r={member:async()=>{},transaction:async(_s,_role,fn)=>fn(db),apiReceipt:async()=>null,admit:async()=>{},snapshot:async()=>owner,
    mutation:async(_s,_name,args,_key,select)=>{const records=JSON.parse(args[0]);writes++;
      assert.equal(records.length,2);assert.equal(records[0].hours,168);assert.equal(records[0].completion,Math.max(80,incoming??0));
      assert.equal(records[0].gameId,'saved-game');assert.equal(records[0].favorite,true);assert.equal(records[0].status,'Played');assert.equal(records[0].gamertag,'Me');assert.equal(records[1].hours,15);
      owner.library=records;return select(db);}};
  const api={repository:r,configuration:{steamLibrary:{load:async()=>({games:[{appid:123,game:{id:'steam-123',name:'Test game',category:'RPG',storeUrl:saved.game.storeUrl},hours:168,completion:incoming,unlocked:null,total:null,completionStatus:'unavailable'}]})}}};
  const response=await steamImportRequest(api,request({appids:[],expectedRevision:7,requestKey:randomUUID()}),'steam-import/refresh','owner');
  assert.equal(response.status,200);assert.equal(writes,1);
});
test('refresh rejects client selections and stale library revisions',async()=>{
  await assert.rejects(steamImportRequest({},request({appids:[123],expectedRevision:1,requestKey:randomUUID()}),'steam-import/refresh','owner'));
  const db={query:async()=>({rows:[proof]})};
  const r={member:async()=>{},apiReceipt:async()=>null,admit:async()=>{},transaction:async(_s,_role,fn)=>fn(db),snapshot:async()=>({libraryRevision:2})};
  await assert.rejects(steamImportRequest({repository:r,configuration:{steamLibrary:{load:async()=>{throw Error('Must not fetch on stale revision');}}}},request({appids:[],expectedRevision:1,requestKey:randomUUID()}),'steam-import/refresh','owner'),{code:'REVISION_CONFLICT'});
});
test('refresh lookup includes owned games beyond the normal top-200 preview',async()=>{
 const games=Array.from({length:205},(_,i)=>({...owned,appid:i+1}));
 const library=createSteamLibrary({key:()=> 'key',fetcher:async()=>Response.json({response:{game_count:205,games}})});
 assert.equal((await library.load(id,null,true)).games.length,205);
});

test('refresh skips Steam titles no longer owned and keeps manual ranks and larger playtime',async()=>{
 const kept={id:randomUUID(),gameId:'ranked',provider:'steam',gamertag:'Player',status:'Playing',hours:200,completion:null,rank:'Gold',favorite:false,game:{name:'Test game',category:'FPS',storeUrl:'https://store.steampowered.com/app/123/'}};
 const removed={...kept,id:randomUUID(),gameId:'removed',game:{name:'Removed',storeUrl:'https://store.steampowered.com/app/999/'}};
 const owner={exists:true,username:'Player',libraryRevision:1,library:[kept,removed]};
 const db={query:async sql=>({rows:sql.includes('identity_url')?[proof]:[]})};
 const r={member:async()=>{},transaction:async(_s,_role,fn)=>fn(db),apiReceipt:async()=>null,admit:async()=>{},snapshot:async()=>owner,mutation:async(_s,_name,args,_key,select)=>{
 const records=JSON.parse(args[0]);assert.equal(records[0].hours,200);assert.equal(records[0].rank,'Gold');assert.equal(records[0].completion,null);assert.equal(records[1].gameId,'removed');assert.equal(records[1].hours,200);return select(db);}};
 let calls=0;
 const response=await steamImportRequest({repository:r,configuration:{steamLibrary:{load:async(_id,selected)=>{calls++;if(selected)assert.deepEqual(selected,[123]);return {games:[{appid:123,game:{id:'ranked',name:'Test game',category:'FPS',storeUrl:kept.game.storeUrl},hours:168,completion:null,unlocked:null,total:null,completionStatus:'unavailable'}]};}}}},request({appids:[],expectedRevision:1,requestKey:randomUUID()}),'steam-import/refresh','owner');
 assert.equal(response.status,200);assert.equal(calls,2);
});
