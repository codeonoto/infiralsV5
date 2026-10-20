import {findGameIcon} from './game-icons.mjs';
import {gameNameKey} from './game-catalog.mjs';

const known=new Map(),cache=new Map(),pending=new Map();
export function rememberGameArtwork(games){
  for(const game of games){if(known.size>=1000)known.delete(known.keys().next().value);known.set(game.id,game);}
}
export function knownArtworkGames(ids){return ids.flatMap(id=>known.has(id)?[known.get(id)]:[]);}

/** Native square icon first; an exact game's square cover is the second choice. */
export async function resolveGameArtwork(game,{key,fetcher=fetch}={}){
  const cacheKey=gameNameKey(game.name);
  const old=cache.get(cacheKey);if(old&&Date.now()-old.at<86400000)return old.icon;
  if(pending.has(cacheKey))return pending.get(cacheKey);
  const work=(async()=>{
    let icon=await findGameIcon(game.name,key,fetcher);
    if(!icon&&key)try{
      const read=async path=>{const response=await fetcher('https://www.steamgriddb.com/api/v2/'+path,{headers:{Authorization:`Bearer ${key}`},redirect:'error',signal:AbortSignal.timeout(2500),next:{revalidate:86400}});if(!response.ok)throw Error('Artwork unavailable');return (await response.json()).data;};
      const matches=await read('search/autocomplete/'+encodeURIComponent(game.name));
      const match=Array.isArray(matches)&&matches.find(item=>gameNameKey(item.name)===cacheKey);
      if(match){const grids=await read(`grids/game/${match.id}`);icon=Array.isArray(grids)&&grids.filter(item=>!item.nsfw&&!item.humor&&!item.is_animated&&item.width===item.height&&item.width>=128&&/^https:\/\/cdn2?\.steamgriddb\.com\/grid\/[^?]+\.(png|webp|jpg|jpeg)$/i.test(item.url)).sort((a,b)=>(Number(b.id)||0)-(Number(a.id)||0))[0]?.url;}
    }catch{/* The client can use this game's existing cover while artwork is unavailable. */}
    if(icon){if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(cacheKey,{at:Date.now(),icon});}
    return icon||null;
  })();pending.set(cacheKey,work);
  try{return await work;}finally{pending.delete(cacheKey);}
}
export async function enrichGameArtwork(games,options={}){
  const result=[];let cursor=0;
  await Promise.all(Array.from({length:Math.min(4,games.length)},async()=>{
    while(cursor<games.length){const game=games[cursor++];const icon=await resolveGameArtwork(game,options);if(icon)result.push({id:game.id,icon});}
  }));return result;
}
