// Refresh only public game catalog snapshots and original artwork.
import fs from 'node:fs/promises';
import {gameCollections} from '../src/lib/member-profile/game-discovery.mjs';
import awards from '../src/content/profile-game-awards.json' with {type:'json'};
import {rawgGame,gameNameKey} from '../src/lib/member-profile/game-catalog.mjs';
import {resolveGameArtwork} from '../src/lib/member-profile/game-artwork.mjs';
const catalogPath='src/content/profile-discovery-catalog.json';
const catalog=JSON.parse(await fs.readFile(catalogPath,'utf8'));
const logos=JSON.parse(await fs.readFile('src/content/profile-collection-logos.json','utf8'));
const read=async(path,parameters={})=>{const url=new URL('https://api.rawg.io/api/'+path);for(const [key,value] of Object.entries({...parameters,key:process.env.RAWG_API_KEY}))url.searchParams.set(key,String(value));const response=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Catalog unavailable');return response.json();};
const key=value=>gameNameKey(value).replace(/\b(19|20)\d{2}\b/g,'').replace(/\bii\b/g,'2').replace(/\biii\b/g,'3').replace(/\s+/g,' ').trim();
const tasks=gameCollections.filter(item=>!catalog.snapshots[item.id]&&item.kind!=='awards');
for(const award of awards.filter(item=>item.status==='complete')){
 const snapshot=catalog.snapshots[`goty-${award.year}`];
 if(!snapshot||snapshot.games.length!==award.nominees.length||Object.entries(award.catalogIds??{}).some(([title,id])=>!snapshot.games.some(game=>game.awardTitle===title&&game.id===`rawg-${id}`)))tasks.push({id:`goty-${award.year}`,kind:'awards',award});
}
let cursor=0;
await Promise.all(Array.from({length:4},async()=>{
 while(cursor<tasks.length){const item=tasks[cursor++];try{
  let results=[],next=false;
  if(item.kind==='awards'){
    for(const title of item.award.nominees){
      const catalogId=item.award.catalogIds?.[title];
      if(catalogId){const game=await read(`games/${catalogId}`);results.push({...game,...(title==='Final Fantasy VII Remake'?{name:title}:{}),awardTitle:title,awardResult:title===item.award.winner?'Winner':'Nominee'});continue;}
      const data=await read('games',{search:title.replace(/ \(\d{4}\)/g,''),page_size:12,search_precise:true});
      const matches=(data.results?.filter(game=>key(game.name)===key(title))??[]).sort((a,b)=>Number(b.released?.startsWith(String(item.award.year)))-Number(a.released?.startsWith(String(item.award.year)))||(b.added??0)-(a.added??0));
      const editionYear=title.match(/\((\d{4})\)/)?.[1];
      const match=editionYear?matches.find(game=>game.released?.startsWith(editionYear)):matches[0];
      if(match)results.push({...match,awardTitle:title,awardResult:title===item.award.winner?'Winner':'Nominee'});else console.log('Unresolved award:',title);
    }
    if(results.length!==item.award.nominees.length)throw Error('Incomplete award catalog');
  }else{
    const parameters={page_size:24,ordering:'-added'};
    if(item.kind==='series'){parameters.search=item.search;parameters.search_precise=true;parameters.search_exact=true;}
    else{const data=await read('publishers',{search:item.search,page_size:20});const publisher=data.results?.find(p=>p.name.toLowerCase()===(item.publisher??item.search).toLowerCase());if(!publisher)throw Error('Publisher missing');parameters.publishers=publisher.id;}
    const data=await read('games',parameters);results=item.kind==='series'?data.results.filter(game=>gameNameKey(game.name).includes(gameNameKey(item.search))):data.results;next=Boolean(data.next);
  }
  const games=results.map(game=>({...rawgGame(game),...(game.awardResult?{awardResult:game.awardResult,awardTitle:game.awardTitle}:{} )})).filter(game=>game.id);
  for(const game of games){const cached=Object.values(catalog.snapshots).flatMap(s=>s.games).find(g=>g.id===game.id);if(cached?.icon&&!cached.icon.includes('placeholder'))game.icon=cached.icon;}
  if(games[0]){
    const representative=games.find(game=>!game.icon.includes('placeholder'))??games[0];
    if(representative.icon.includes('placeholder')){const icon=await resolveGameArtwork(representative,{key:process.env.STEAMGRIDDB_API_KEY});if(icon)representative.icon=icon;}
    if(item.kind==='series'&&!logos[item.id])logos[item.id]=representative.icon.includes('placeholder')?representative.art:representative.icon;
  }
  catalog.snapshots[item.id]={games,hasMore:next,page:1};console.log(item.id,games.length);
 }catch{console.log('FAILED',item.id);}}
}));
await fs.writeFile(catalogPath,JSON.stringify(catalog,null,2)+'\n');
await fs.writeFile('src/content/profile-collection-logos.json',JSON.stringify(logos,null,2)+'\n');
await fs.writeFile('assets/profile-design/expanded-catalog-sources.json',JSON.stringify({updatedAt:new Date().toISOString(),provider:'RAWG API',awards},null,2)+'\n');
