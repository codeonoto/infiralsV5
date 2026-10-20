import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import icons from '../src/content/profile-rank-icons.json' with {type:'json'};
import gameIcons from '../src/content/profile-game-icon-overrides.json' with {type:'json'};
import {gameRankSystem,gameRankNames} from '../src/lib/member-profile/game-rank-system.mjs';
import {syncCatalogRanks} from '../src/lib/member-profile/catalog-ranks.mjs';

test('COD uses real transparent PNG pixels so its theme tint cannot create a black square',async()=>{
  const cod=gameIcons.find(game=>game.appid===1938090);
  const stats=await sharp(await readFile(new URL(`../public${cod.icon}`,import.meta.url))).stats();
  assert.equal(cod.iconTone,'dark');
  assert.equal(stats.channels[3].min,0);
  assert.ok(stats.channels[3].mean<200);
});

test('imported copies resolve to their own rank system without applying modern COD ranks to older games',()=>{
  for(const [appid,system] of [['578080','pubg'],['1938090','cod'],['359550','rainbow']])assert.equal(gameRankSystem({name:'Imported game',storeUrl:`https://store.steampowered.com/app/${appid}/`,rankSystem:'steam-unranked'}),system);
  assert.equal(gameRankSystem({name:'PUBG: BATTLEGROUNDS',rankSystem:'generic'}),'pubg');
  assert.equal(gameRankSystem({name:'Call of Duty®: Warzone™',rankSystem:'generic'}),'cod');
  assert.equal(gameRankSystem({name:"Tom Clancy’s Rainbow Six Siege X",rankSystem:'generic'}),'rainbow');
  assert.equal(gameRankSystem({name:'Call of Duty: Black Ops III',rankSystem:'steam-unranked'}),'steam-unranked');
  assert.equal(gameRankSystem({name:'Rainbow Six Extraction',rankSystem:'steam-unranked'}),'steam-unranked');
});

test('all requested game badges decode as actual local images, including the highest ranks',async()=>{
  for(const [system,highest] of [['pubg','master'],['cod','top 250'],['rainbow','champion']]){
    assert.ok(icons[system][highest]);
    for(const path of new Set(Object.values(icons[system]))){
      const bytes=await readFile(new URL(`../public${path}`,import.meta.url));
      const metadata=await sharp(bytes).metadata();
      assert.ok(metadata.width>0&&metadata.height>0,path);
      assert.ok(metadata.hasAlpha,`${path} must preserve transparent edges`);
    }
  }
});

test('library saves repair older imported rank allowlists using stored catalog metadata',async()=>{
  const rows=[{game_id:'steam-1938090-fps',title:'Call of Duty',category:'FPS',ranks:['Unranked','Legacy tier'],metadata:{rankSystem:'steam-unranked'}},{game_id:'minecraft',title:'Minecraft',category:'Sandbox',ranks:[],metadata:{}}];
  const updates=[];
  const db={query:async(sql,args)=>{
    if(sql.startsWith('select '))return {rows};
    updates.push(args);rows.find(row=>row.game_id===args[0]).ranks=args[1];return {rows:[]};
  }};
  await syncCatalogRanks(db,rows.map(row=>row.game_id));
  assert.equal(updates.length,1);
  assert.ok(updates[0][1].includes('Crimson III'));
  assert.ok(updates[0][1].includes('Top 250'));
  assert.ok(updates[0][1].includes('Legacy tier'));
  assert.deepEqual(updates[0][1].slice(0,-1),gameRankNames({id:rows[0].game_id}));
  await syncCatalogRanks(db,rows.map(row=>row.game_id));assert.equal(updates.length,1);
});

test('all five mobile shooters resolve distinct mobile ladders and every selectable rank has a local badge',async()=>{
  const cases=[['mobile-bgmi','Battlegrounds Mobile India','pubg-mobile'],['mobile-pubg-mobile','PUBG Mobile','pubg-mobile'],['mobile-cod-mobile','Call of Duty: Mobile','cod-mobile'],['mobile-free-fire','Garena Free Fire','free-fire'],['mobile-free-fire-max','Free Fire MAX','free-fire']];
  for(const [id,name,system] of cases){
    const game={id,name,category:id.includes('free-fire')?'Shooter':'FPS',rankSystem:'steam-unranked'};
    assert.equal(gameRankSystem(game),system);
    const ladder=gameRankNames(game);assert.ok(ladder.length>10);
    for(const rank of ladder.filter(rank=>rank!=='Unranked')){
      const url=icons[system][rank.toLowerCase()];assert.ok(url,system+': '+rank);
      const [path,rectangle]=url.split('#');const meta=await sharp(await readFile(new URL('../public'+path,import.meta.url))).metadata();
      assert.ok(meta.width>0&&meta.height>0);
      if(rectangle){const [x,y,w,h]=rectangle.split(',').map(Number);assert.ok(x+w<=meta.width&&y+h<=meta.height);}
    }
  }
});
