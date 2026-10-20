import test from 'node:test';
import assert from 'node:assert/strict';
import {ProfileApi} from '../src/lib/member-profile/api.mjs';
import {ProfileError} from '../src/lib/member-profile/errors.mjs';
import {rawgGame,gameCategory,gameCategories} from '../src/lib/member-profile/game-catalog.mjs';
import {findGameIcon} from '../src/lib/member-profile/game-icons.mjs';
import sharp from 'sharp';
import {expandGameSearch} from '../src/lib/member-profile/game-discovery.mjs';
import {createGameSearch} from '../src/lib/member-profile/game-search-service.mjs';
import {gameAccountProvider,normalizeGameEdition} from '../src/lib/member-profile/game-provider.mjs';

const origin='http://localhost:3001';
function setup(searchGames,authenticated=true) {
  const writes=[];
  const repository={
    transaction:async (_subject,_role,run)=>run({query:async (sql,args)=>{writes.push({sql,args});return {rows:[]};}}),
    member:async()=>{},admit:async()=>{},
  };
  const api=new ProfileApi(repository,null,{enabled:true,authURL:origin,anonKey:'test',origin,searchGames});
  api.subject=async()=>{if(!authenticated)throw new ProfileError('SESSION_EXPIRED');return 'owner';};
  const request=(body,requestOrigin=origin)=>api.handle(new Request(origin+'/api/member-profile/game-search',{
    method:'POST',headers:{origin:requestOrigin,'content-type':'application/json'},body:JSON.stringify(body),
  }),'game-search');
  return {request,writes};
}
test('authenticated search registers server metadata for persistent library saves',async()=>{
  const game={id:'rawg-123',name:'Test game',category:'FPS',provider:'manual'};
  const {request,writes}=setup(async query=>{assert.equal(query,'Test');return Response.json({games:[game]});});
  const response=await request({query:'Test'});
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{games:[game]});
  assert.deepEqual(writes[0].args,['rawg-123','manual','Test game','FPS',['Unranked','Bronze','Silver','Gold','Platinum','Diamond','Master','Champion'],JSON.stringify(game)]);
});
test('search rejects client-supplied game metadata and unauthenticated or cross-origin requests',async()=>{
  const search=()=>{throw Error('must not search');};
  assert.equal((await setup(search).request({query:'Test',games:[]})).status,400);
  assert.equal((await setup(search,false).request({query:'Test'})).status,401);
  assert.equal((await setup(search).request({query:'Test'},'https://other.test')).status,403);
});
test('upstream failure does not register games or pretend the search was empty',async()=>{
  const {request,writes}=setup(async()=>Response.json({error:'Search unavailable'},{status:502}));
  assert.equal((await request({query:'Test'})).status,502);
  assert.equal(writes.length,0);
});
test('non-Steam games remain manual and sandbox games stay out of FPS',()=>{
  const game=rawgGame({id:22511,name:'Minecraft',tags:[{slug:'sandbox'}],genres:[{slug:'adventure',name:'Adventure'}]});
  assert.equal(game.provider,'manual');assert.equal(game.category,'Sandbox');assert.equal(game.catalogSource,'rawg');
  assert.equal(gameCategory({tags:[{slug:'fps'}],genres:[]}),'FPS');
  assert.equal(gameCategory({tags:[{slug:'first-person'}],genres:[{slug:'role-playing-games-rpg'}]}),'RPG');
});
test('catalog games reuse known IDs and ranks instead of duplicating existing games',()=>{
  const known={id:'apex',name:'Apex Legends™',category:'FPS',rankSystem:'apex',provider:'steam'};
  assert.equal(rawgGame({id:77,name:'Apex Legends'},[known]).id,known.id);
  assert.equal(rawgGame({id:'77',name:'bad'}),null);
  assert.equal(rawgGame({id:77,name:'Test',background_image:'https://untrusted.test/image.jpg'}).icon,'/assets/profile-design/games/game-placeholder.svg');
});
test('all genres are retained and an FPS genre takes priority over other categories',()=>{
  const game=rawgGame({id:12,name:'Mixed game',genres:[{slug:'adventure',name:'Adventure'},{slug:'fps',name:'FPS'},{slug:'action',name:'Action'}],background_image:'https://media.rawg.io/media/banner.jpg'});
  assert.equal(game.category,'FPS');
  assert.deepEqual(gameCategories(game),['FPS','Adventure','Action']);
  assert.equal(game.icon,'/assets/profile-design/games/game-placeholder.svg');
  assert.equal(game.art,'https://media.rawg.io/media/banner.jpg');
  assert.deepEqual(gameCategories({category:'FPS',genre:'Action · Adventure'}),['FPS','Action','Adventure']);
});
test('logo lookup accepts exact games and static icon images, never screenshots',async()=>{
  const requests=[];
  const icon=await findGameIcon('Mixed game','server-key',async(url,options)=>{
    if(String(url).includes('/icon/'))return Response.json({});
    requests.push(url);assert.equal(options.headers.Authorization,'Bearer server-key');
    return Response.json({data:url.includes('/search/')?[{id:12,name:'Mixed game'}]:[
      {url:'https://media.rawg.io/banner.jpg',width:512,height:512},
      {url:'https://cdn2.steamgriddb.com/logo/wide.png',width:512,height:512},
      {url:'https://cdn2.steamgriddb.com/icon/wide.png',width:512,height:128},
      {url:'https://cdn2.steamgriddb.com/icon/abc.png',width:256,height:256},
      {url:'https://cdn2.steamgriddb.com/icon/opaque.jpg',width:512,height:512,style:'official',score:100},
      {url:'https://cdn2.steamgriddb.com/icon/tiny.png',width:32,height:32,style:'official',score:100},
    ]});
  });
  assert.equal(icon,'https://cdn2.steamgriddb.com/icon/abc.png');assert.equal(requests.length,2);
  assert.equal(await findGameIcon('Missing',undefined,()=>{throw Error('must not request');}),null);
  assert.equal(await findGameIcon('Mixed game','key',async()=>Response.json({data:[{id:12,name:'Mixed game sequel'}]})),null);
});

test('search expands abbreviations and corrects common misspellings without changing correct titles',()=>{
  assert.equal(expandGameSearch('GTA5'),'grand theft auto 5');
  assert.equal(expandGameSearch('AC mirage'),"assassin's creed mirage");
  assert.equal(expandGameSearch('RE4'),'resident evil 4');
  assert.equal(expandGameSearch('minecrft'),'minecraft');
  assert.equal(expandGameSearch('palwrold'),'palworld');
  assert.equal(expandGameSearch('PUBG Battlegrounds'),'pubg battlegrounds');
});
test('prepared discovery opens without upstream requests with ranked games and related artwork',async()=>{
  const search=createGameSearch({key:'key',bootstrap:true,fetcher:async()=>{throw Error('Prepared discovery must not wait for upstream');}});
  const data=await (await search('')).json();
  assert.ok(data.games.length>=15);
  assert.ok(data.games.every(game=>!game.icon.includes('placeholder')||game.art&&!game.art.includes('placeholder')));
  assert.equal(data.games[0].name,'Counter-Strike 2');
  assert.ok(!data.games.some(game=>/^Grand Theft Auto V$/i.test(game.name)));
  const series=await (await search('','all','resident-evil')).json();
  assert.ok(series.games.length>0);
});
test('game shortcuts respect Riot and Ubisoft rather than the storefront provider',()=>{
  assert.equal(gameAccountProvider({name:'VALORANT',provider:'steam'}),'riot');
  assert.equal(gameAccountProvider({name:'Rainbow Six Siege',provider:'steam'}),'ubisoft');
  assert.equal(gameAccountProvider({name:'Counter-Strike 2',provider:'steam'}),'steam');
  assert.equal(normalizeGameEdition({name:'Grand Theft Auto V'}).name,'Grand Theft Auto V Legacy');
  assert.equal(normalizeGameEdition({name:'Grand Theft Auto V Enhanced'}).name,'Grand Theft Auto V Enhanced');
});
test('series catalogs paginate and publisher catalogs use a resolved publisher ID',async()=>{
  const calls=[];
  const search=createGameSearch({key:'server-key',fetcher:async raw=>{
    const url=new URL(raw);calls.push(url);
    if(url.pathname.endsWith('/publishers'))return Response.json({results:[{id:9,name:'Capcom'}]});
    return Response.json({next:'https://api.rawg.io/api/games?page=3',results:[{id:123,name:'Resident Evil 4',genres:[]}]});
  }});
  const result=await (await search('','all','resident-evil',2)).json();
  assert.equal(result.hasMore,true);assert.equal(result.page,2);
  assert.equal(calls[0].searchParams.get('search'),'Resident Evil');
  assert.equal(calls[0].searchParams.get('page'),'2');
  await search('','all','capcom');
  assert.equal(calls.at(-1).searchParams.get('publishers'),'9');
  assert.equal((await search('','all','forged',1)).status,400);
  assert.equal((await search('','all','all',201)).status,400);
});
test('authenticated catalog pagination retains metadata and rejects arbitrary collections',async()=>{
  const search=setup(async(query,category,collection,page)=>{
    assert.equal(collection,'resident-evil');assert.equal(page,2);
    return Response.json({games:[],page,hasMore:true});
  });
  assert.deepEqual(await (await search.request({query:'',collection:'resident-evil',page:2})).json(),{games:[],page:2,hasMore:true});
  assert.equal((await search.request({query:'',collection:'forged',page:1})).status,400);
});
test('icon selection prefers the newest dark readable PNG over white and older variants',async()=>{
  const pixels=async color=>sharp({create:{width:128,height:128,channels:4,background:color}}).png().toBuffer();
  const white=await pixels({r:255,g:255,b:255,alpha:1}),dark=await pixels({r:30,g:40,b:30,alpha:1});
  const root='https://cdn2.steamgriddb.com/icon/';
  const icon=await findGameIcon('Test','key',async raw=>{
    const url=String(raw);
    if(url.startsWith(root))return new Response(url.endsWith('white.png')?white:dark,{headers:{'content-type':'image/png'}});
    return Response.json({data:url.includes('/search/')?[{id:1,name:'Test'}]:[
      {url:root+'old.png',width:128,height:128,uploaded:100},
      {url:root+'white.png',width:128,height:128,uploaded:300},
      {url:root+'new.png',width:128,height:128,uploaded:200},
    ]});
  });
  assert.equal(icon,root+'new.png');
});
