import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gameCategoryNames} from '../src/lib/member-profile/game-categories.mjs';
import discovery from '../src/content/profile-discovery-catalog.json' with {type:'json'};
import {rawgGame,gameCategory,gameCategories} from '../src/lib/member-profile/game-catalog.mjs';
import {withCurrentGameIcon} from '../src/lib/member-profile/current-game-icons.mjs';
import {steamGame} from '../src/lib/member-profile/steam-library.mjs';

test('deployment schema accepts every category emitted by search, including Uncharted Action and Shooter results',async()=>{
  const sql=await readFile(new URL('../supabase/migrations/20261016091534_member_profile_catalog_categories.sql',import.meta.url),'utf8');
  const values=sql.match(/check\(category in \(([\s\S]*?)\)\)/)[1];
  const allowed=[...values.matchAll(/'([^']+)'/g)].map(match=>match[1]);
  const dynamic=await readFile(new URL('../supabase/migrations/20261016095217_member_profile_dynamic_genres.sql',import.meta.url),'utf8');
  assert.match(dynamic,/char_length\(btrim\(category\)\) between 1 and 80/);
  for(const category of [...gameCategoryNames,'Others'])assert.ok(category.length>0&&category.length<=80,category);
  assert.ok(allowed.includes('Action'));assert.ok(allowed.includes('Shooter'));
});

test('existing Others catalog entries resolve from their actual genres across cards and category filters',()=>{
  const games=Object.values(discovery.snapshots).flatMap(snapshot=>snapshot.games).filter(game=>game.category==='Others');
  assert.ok(games.length>0);
  for(const game of games){
    const normalized=withCurrentGameIcon(game);
    assert.notEqual(normalized.category,'Others',game.name);
    assert.notEqual(normalized.category,'Uncategorized',game.name);
    assert.ok(gameCategories(normalized).includes(normalized.category),game.name);
    assert.equal(gameCategories(normalized).includes('Others'),false);
    assert.equal(normalized.id,game.id);
  }
});
test('provider genre names and slugs cover platformers, fighting, casual and MMO without generic Others',()=>{
  for(const [slug,name,expected] of [['platformer','Platformer','Platformer'],['fighting','Fighting','Fighting'],['casual','Casual','Casual'],['massively-multiplayer','Massively Multiplayer','MMO'],['role-playing-games-rpg','Role-playing Games','RPG']]){
    assert.equal(gameCategory({genres:[{slug,name}]}),expected);
    assert.equal(rawgGame({id:1,name:'Example',genres:[{slug,name}]}).category,expected);
  }
  assert.equal(gameCategory({genres:[{name:'Action'}]}),'Action');
  assert.equal(gameCategory({genres:[{slug:'action'}],tags:[{slug:'survival-horror'}]}),'Horror');
});
test('Steam MOBA tags are not Strategy, and available named genres work when mapped tag IDs are missing',()=>{
  const owned={appid:1,name:'Example'};
  assert.equal(steamGame(owned,{tags:[{tagid:1718}]}).category,'MOBA');
  assert.equal(steamGame(owned,{genres:[{name:'Platformer'}]}).category,'Platformer');
  assert.equal(steamGame(owned,{tags:[{name:'FPS'},{name:'Action'}]}).category,'FPS');
  const known={id:'known',name:'Example',storeUrl:'https://store.steampowered.com/app/1/',category:'Others',genre:'Action'};
  assert.equal(steamGame(owned,{tags:[{tagid:19}]},[known]).category,'Action');
});
test('missing genre information is not fabricated and alias labels do not create duplicate category filters',()=>{
  assert.equal(gameCategory({}),'Uncategorized');
  assert.deepEqual(gameCategories({category:'Others',categories:['others','RPG','Role-playing games','Action'],genre:'RPG · Action'}),['RPG','Action']);
  assert.deepEqual(gameCategories({category:'Others',genre:'Others'}),[]);
});
