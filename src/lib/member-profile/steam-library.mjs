import {ProfileError} from './errors.mjs';
import {findGameIcon} from './game-icons.mjs';
import {withCurrentGameIcon} from './current-game-icons.mjs';
import {steamTagCategories,providerCategories,categoryLabels,classifyCategories} from './game-categories.mjs';
import {enrichGameMetadata} from './game-metadata.mjs';

export function steamCompletion(stats) {
  const achievements=stats?.success===true?stats.achievements:null;
  if(Array.isArray(achievements)&&achievements.length) {
    const unlocked=achievements.filter(item=>item.achieved===1).length;
    return {unlocked,total:achievements.length,completion:Math.round(unlocked/achievements.length*100),completionStatus:'available'};
  }
  const error=typeof stats?.error==='string'?stats.error:'';
  const completionStatus=/private|not public/i.test(error)?'private':Array.isArray(achievements)||/no stats|no achievements|no schema/i.test(error)?'unsupported':'unavailable';
  return {unlocked:null,total:null,completion:null,completionStatus};
}
export function steamGame(owned,store,known=[]) {
  const reference=known.find(game=>game.storeUrl===`https://store.steampowered.com/app/${owned.appid}/`);
  const categories=categoryLabels([...(store?.tags??[]).flatMap(tag=>[steamTagCategories[tag.tagid],...providerCategories([tag])]),...providerCategories(store?.genres??[])]);
  const knownCategory=reference&&withCurrentGameIcon(reference).category;
  const category=categories.includes('FPS')?'FPS':knownCategory&&!/^(others?|uncategorized)$/i.test(knownCategory)?knownCategory:classifyCategories(categories);
  const reuse=reference&&reference.category===category;
  const icon=/^[a-f0-9]{40}$/.test(owned.img_icon_url??'')?`https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${owned.appid}/${owned.img_icon_url}.jpg`:'/assets/profile-design/games/game-placeholder.svg';
  return withCurrentGameIcon({legacyGameId:reference?.id,id:reuse?reference.id:`steam-${owned.appid}-${category.toLowerCase()}`,name:owned.name.slice(0,160),category,categories:[...new Set([category,...categories])],genre:reference?.genre??category,description:reference?.description||store?.basic_info?.short_description||'',
    icon:reference?.icon??icon,art:reference?.art??`https://cdn.cloudflare.steamstatic.com/steam/apps/${owned.appid}/header.jpg`,ranked:reuse?reference.ranked:false,rankSystem:reuse?reference.rankSystem:category==='FPS'?'steam-unranked':'',provider:'steam',storeUrl:`https://store.steampowered.com/app/${owned.appid}/`,isFree:reference?.isFree??false});
}
/** @param {{fetcher?:typeof fetch,catalog?:import('../../components/account/profile-design/profile-games-model').LibraryGame[],key?:()=>string|undefined,iconKey?:()=>string|undefined,metadataKey?:()=>string|undefined}} [options] */
export function createSteamLibrary({fetcher=fetch,catalog=[],key=()=>process.env.STEAM_WEB_API_KEY,iconKey=()=>process.env.STEAMGRIDDB_API_KEY,metadataKey=()=>process.env.RAWG_API_KEY}={}) {
  async function read(path,parameters,allowFailure=false) {
    const secret=key();if(!secret)throw new ProfileError('STEAM_NOT_CONFIGURED');
    const url=new URL('https://api.steampowered.com/'+path);url.searchParams.set('key',secret);
    if(path.startsWith('IPlayerService/'))url.searchParams.set('input_json',JSON.stringify(parameters));
    else for(const [name,value] of Object.entries(parameters))url.searchParams.set(name,String(value));
    try {
      const response=await fetcher(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
      if(!response.ok&&!allowFailure)throw Error('Steam unavailable');
      return await response.json();
    } catch {throw new ProfileError('STEAM_UNAVAILABLE');}
  }
  return {async load(steamid,selected=null,listOnly=false) {
    if(!/^\d{17}$/.test(steamid))throw new ProfileError('FORBIDDEN');
    const data=await read('IPlayerService/GetOwnedGames/v1/',{steamid,include_appinfo:true,include_played_free_games:true,...(selected?{appids_filter:selected}:{})});
    if(!Number.isInteger(data.response?.game_count))throw new ProfileError('STEAM_LIBRARY_PRIVATE');
    const played=(data.response.games??[]).filter(game=>Number.isSafeInteger(game.appid)&&game.appid>0&&typeof game.name==='string'&&Number.isFinite(game.playtime_forever)&&game.playtime_forever>0);
    if(listOnly)return {games:played.map(game=>({appid:game.appid,game:steamGame(game,null,catalog)})),totalPlayed:played.length};
    const owned=selected?selected.map(id=>{const game=played.find(game=>game.appid===id);if(!game)throw new ProfileError('FORBIDDEN');return game;}):played.sort((a,b)=>b.playtime_forever-a.playtime_forever).slice(0,200);
    const store=new Map();
    // Genre tags are public metadata. Missing metadata stays explicitly uncategorized.
    await Promise.all(Array.from({length:Math.ceil(owned.length/50)},async(_,index)=>{
      const batch=owned.slice(index*50,index*50+50);
      try {
        const input={ids:batch.map(game=>({appid:game.appid})),context:{language:'english',country_code:'US'},data_request:{include_tag_count:20,include_basic_info:true}};
        const response=await fetcher('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json='+encodeURIComponent(JSON.stringify(input))+'&key='+encodeURIComponent(key()??''),{next:{revalidate:86400},redirect:'error',signal:AbortSignal.timeout(4000)});
        if(response.ok)for(const item of (await response.json()).response?.store_items??[])store.set(item.appid,item);
      } catch { /* Ownership and playtime never depend on public store metadata. */ }
    }));
    const games=owned.map(game=>({appid:game.appid,game:steamGame(game,store.get(game.appid),catalog),hours:Math.round(game.playtime_forever/60*100)/100,completion:null,unlocked:null,total:null,completionStatus:'unavailable'}));
    // Verify missing classifications before commit; preview stays bounded even for
    // a large library. Selected imports always receive the independent lookup.
    const unresolved=games.filter(item=>item.game.category==='Uncategorized'||item.game.categorySource==='series').slice(0,selected?10:12);
    const metadataSignal=AbortSignal.timeout(4000);let metadataCursor=0;
    await Promise.all(Array.from({length:Math.min(6,unresolved.length)},async()=>{
      while(metadataCursor<unresolved.length&&!metadataSignal.aborted){const item=unresolved[metadataCursor++];item.game=withCurrentGameIcon(await enrichGameMetadata(item.game,{fetcher,key:metadataKey(),signal:metadataSignal}));}
    }));
    if(selected) {
      let cursor=0;
      await Promise.all(Array.from({length:Math.min(5,games.length)},async()=>{
        while(cursor<games.length) {
          const game=games[cursor++];
          // Only selected imports need artwork enrichment; preserve the original PNG URL and transparency.
          if(!game.game.icon.startsWith('/assets/')) {
            const icon=await findGameIcon(game.game.name,iconKey(),fetcher);
            if(icon)game.game.icon=icon;
          }
          try {
            const result=await read('ISteamUserStats/GetPlayerAchievements/v1/',{steamid,appid:game.appid,l:'english'},true);
            Object.assign(game,steamCompletion(result.playerstats));
            // FPS cards keep their rank field; Steam does not provide competitive rank.
            if(game.game.category==='FPS')game.completion=null;
          } catch { /* Missing achievements stay unavailable, never a fabricated 0%. */ }
        }
      }));
    }
    return {games,totalPlayed:played.length};
  }};
}
