import test from 'node:test';
import assert from 'node:assert/strict';
import {checkGameCategories} from '../src/lib/member-profile/category-check.mjs';
import {ProfileApi} from '../src/lib/member-profile/api.mjs';

test('background check assigns exact matched genres, repairs known sports series and leaves unknown titles unresolved',async()=>{
 const games=[{id:'fifa',name:'FIFA 23',category:'Uncategorized'},{id:'found',name:'Unique Game',category:'Uncategorized'},{id:'missing',name:'Unmatched Game',category:'Uncategorized'}];
 const result=await checkGameCategories(games,{key:'test',fetcher:async url=>Response.json({results:new URL(url).searchParams.get('search')==='Unique Game'?[{name:'Unique Game',genres:[{slug:'platformer'}]}]:[]})});
 assert.deepEqual(result.map(game=>[game.id,game.category]).sort(),[['fifa','Sports'],['found','Platformer']]);
});
test('background endpoint uses only owned stored games, saves category metadata and ignores client-supplied genres',async()=>{
 const writes=[];const stored={id:'rawg-1',name:'Unique Game',category:'Uncategorized'};
 const repository={transaction:async(_subject,_role,fn)=>fn({query:async(sql,args)=>{writes.push({sql,args});return {rows:sql.startsWith('select c.game_id')?[{game_id:stored.id,metadata:stored}]:[]};}}),member:async()=>{},admit:async()=>{}};
 const api=new ProfileApi(repository,null,{enabled:true,origin:'http://localhost:3001',authURL:'http://localhost:3001',anonKey:'test',gameCategories:async games=>games.map(game=>({...game,category:'Platformer',categories:['Platformer'],genre:'Platformer'}))});
 api.subject=async()=> 'owner';
 const request=input=>api.handle(new Request('http://localhost:3001/api/member-profile/game-categories',{method:'POST',headers:{origin:'http://localhost:3001','content-type':'application/json'},body:JSON.stringify(input)}),'game-categories');
 assert.equal((await request({gameIds:[stored.id]})).status,200);
 const read=writes.find(item=>item.sql.startsWith('select c.game_id'));assert.equal(read.args[0],'owner');assert.match(read.sql,/l.owner_id=\$1/);
 const update=writes.find(item=>item.sql.startsWith('update member_profile.catalog'));assert.equal(update.args[1],'Platformer');assert.equal(JSON.parse(update.args[2]).icon,undefined);
 assert.equal((await request({gameIds:[stored.id],category:'FPS'})).status,400);
});
