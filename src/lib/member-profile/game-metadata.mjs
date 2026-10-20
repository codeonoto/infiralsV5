import {gameNameKey,gameCategory} from './game-catalog.mjs';
import {providerCategories,categoryLabels} from './game-categories.mjs';

const placeholder='/assets/profile-design/games/game-placeholder.svg';
export function steamDetailsGame(appid,data,catalog=[]) {
  if(data?.type!=='game'||typeof data.name!=='string')return null;
  const storeUrl=`https://store.steampowered.com/app/${appid}/`;
  const known=catalog.find(game=>game.storeUrl===storeUrl||String(appid)===(/\/app\/(\d+)(?:\/|$)/.exec(game.storeUrl??'')?.[1]??/^steam-(\d+)(?:-|$)/.exec(game.id??'')?.[1]));
  const categories=categoryLabels((data.genres??[]).map(genre=>genre.description));
  const category=known?.category&&!/^(others?|uncategorized)$/i.test(known.category)?known.category:gameCategory({genres:categories});
  return {...known,id:known?.id??`steam-${appid}`,name:data.name,category:category==='Uncategorized'?known?.category??category:category,categories,genre:categories.join(' · '),
    description:(data.short_description??'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').trim(),
    art:data.header_image??placeholder,icon:known?.icon??placeholder,ranked:known?.ranked??false,rankSystem:known?.rankSystem??(category==='FPS'?'steam-unranked':''),provider:'steam',storeUrl,isFree:Boolean(data.is_free)};
}
function storeMetadata(data){
 const categories=categoryLabels((data.genres??[]).map(genre=>genre.description));
 const software=data.type==='software'||(data.genres??[]).some(genre=>Number(genre.id)>=51&&Number(genre.id)<=60);
 return {category:software?(categories.includes('Utilities')?'Utilities':'Software'):categories.includes('Sports')?'Sports':categories[0]??'Uncategorized',categories,genre:categories.join(' · ')};
}

// Cross-check catalog metadata, not account ownership, playtime or achievements.
export async function enrichGameMetadata(game,{fetcher=fetch,key,signal}={}) {
  const read=async url=>{
    const response=await fetcher(url,{redirect:'error',next:{revalidate:86400},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(1600)]):AbortSignal.timeout(1600)});
    if(!response.ok)throw Error('Metadata unavailable');return response.json();
  };
  const appid=/\/app\/(\d+)(?:\/|$)/.exec(game.storeUrl??'')?.[1]??/^steam-(\d+)(?:-|$)/.exec(game.id??'')?.[1];
  if(appid)try{
    const details=await read(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=english`);
    const resolved=details[appid]?.success&&storeMetadata(details[appid].data);
    if(resolved&&resolved.category!=='Uncategorized')return {...game,category:resolved.category,categories:categoryLabels([resolved.category,...resolved.categories,...(game.categories??[])]),genre:resolved.genre,categorySource:'steam-store'};
  }catch{/* The independent catalog is still available. */}
  if(key)try{
    const url=new URL('https://api.rawg.io/api/games');url.searchParams.set('key',key);url.searchParams.set('search',game.name);url.searchParams.set('page_size','6');url.searchParams.set('search_precise','true');
    const result=await read(url);
    const title=value=>gameNameKey(value).replace(/^ea sports /,'');
    const match=result.results?.find(item=>typeof item.name==='string'&&title(item.name)===title(game.name));
    const category=match&&gameCategory(match);
    if(category&&category!=='Uncategorized')return {...game,category,categories:categoryLabels([category,...providerCategories([...(match.genres??[]),...(match.tags??[])]),...(game.categories??[])]),genre:providerCategories(match.genres??[]).join(' · ')||category,categorySource:'rawg'};
  }catch{/* Keep the existing metadata when neither provider can verify a match. */}
  return game;
}

export async function searchSteamCatalog(query,{fetcher=fetch,catalog=[]}={}) {
  const response=await fetcher(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=english&cc=US`,{redirect:'error',next:{revalidate:3600},signal:AbortSignal.timeout(2000)});
  if(!response.ok)throw Error('Steam search unavailable');
  const result=await response.json();if(!Array.isArray(result.items))throw Error('Invalid Steam search');
  const items=result.items.filter(item=>item.type==='app'&&Number.isSafeInteger(item.id)&&item.id>0).slice(0,8);
  const games=await Promise.allSettled(items.map(async item=>{
    const response=await fetcher(`https://store.steampowered.com/api/appdetails?appids=${item.id}&l=english`,{redirect:'error',next:{revalidate:86400},signal:AbortSignal.timeout(1500)});
    if(!response.ok)return null;const details=await response.json();return details[item.id]?.success?steamDetailsGame(item.id,details[item.id].data,catalog):null;
  }));
  return games.flatMap(result=>result.status==='fulfilled'&&result.value?[result.value]:[]);
}
