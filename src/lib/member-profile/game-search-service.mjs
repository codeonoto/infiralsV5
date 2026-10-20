import {mobileGames} from './mobile-games.mjs';
import {rawgGame,gameNameKey} from './game-catalog.mjs';
import {expandGameSearch,gameCollections} from './game-discovery.mjs';
import discovery from '../../content/profile-discovery-catalog.json' with {type:'json'};
import {withCurrentGameIcon} from './current-game-icons.mjs';
import {searchSteamCatalog} from './game-metadata.mjs';
import {rememberGameArtwork} from './game-artwork.mjs';
/** @param {{key?:string,catalog?:Array<any>,fetcher?:typeof fetch,bootstrap?:boolean}} options */
function createRawgSearch({key,catalog=[],fetcher=fetch,bootstrap=false}) {
  return async function search(query,category='all',collection='all',page=1) {
    if(!key)return Response.json({games:[],error:'Game search is unavailable.'},{status:503});
    if(!Number.isSafeInteger(page)||page<1||page>200||collection!=='all'&&!gameCollections.some(item=>item.id===collection))return Response.json({games:[],error:'Invalid catalog.'},{status:400});
    if(bootstrap&&!query.trim()&&category==='all'&&page===1&&discovery.snapshots[collection]) {
      const snapshot=discovery.snapshots[collection];
      return Response.json({...snapshot,games:snapshot.games.map(game=>{
        const known=catalog.find(item=>gameNameKey(item.name)===gameNameKey(game.name));
        return withCurrentGameIcon(known?{...game,...known,categories:game.categories}:game);
      })});
    }
    try {
      const read=async(path,parameters)=>{
        const url=new URL('https://api.rawg.io/api/'+path);
        for(const [name,value] of Object.entries({...parameters,key}))url.searchParams.set(name,String(value));
        const response=await fetcher(url,{next:{revalidate:3600},signal:AbortSignal.timeout(3000),redirect:'error'});
        if(!response.ok)throw Error('Catalog unavailable');
        return response.json();
      };
      const selected=gameCollections.find(item=>item.id===collection);
      const expanded=expandGameSearch(query,catalog.map(game=>game.name));
      const parameters={page,page_size:24,search_precise:false,search_exact:false};
      if(expanded)parameters.search=expanded;
      else parameters.ordering='-added';
      if(selected?.kind==='series') {
        parameters.search=gameNameKey(expanded).startsWith(gameNameKey(selected.search))?expanded:[selected.search,expanded].filter(Boolean).join(' ');
        parameters.search_precise=true;
        parameters.search_exact=true;
      }
      if(selected?.kind==='publisher') {
        const publishers=await read('publishers',{search:selected.search,page_size:20});
        const publisher=publishers.results?.find(item=>item.name.toLowerCase()===(selected.publisher??selected.search).toLowerCase());
        if(!publisher)throw Error('Publisher unavailable');
        parameters.publishers=publisher.id;
      }
      const genres={Action:'action',Adventure:'adventure',RPG:'role-playing-games-rpg',Strategy:'strategy',Indie:'indie',Puzzle:'puzzle',Racing:'racing',Sports:'sports',Simulation:'simulation',Arcade:'arcade'};
      const tags={FPS:'fps',Sandbox:'sandbox',Survival:'survival',Souls:'souls-like'};
      if(genres[category])parameters.genres=genres[category];
      if(tags[category])parameters.tags=tags[category];
      const data=await read('games',parameters);
      if(!Array.isArray(data.results))throw Error('Invalid catalog');
      const seriesKey=value=>gameNameKey(value.replace(/['’]/g,''));
      const matches=selected?.kind==='series'?data.results.filter(game=>seriesKey(game.name??'').includes(seriesKey(selected.search))):data.results;
      const games=matches.map(game=>rawgGame(game,catalog)).filter(Boolean);
      // Artwork has its own authenticated enrichment endpoint. Text search must
      // not wait for icon lookup, image downloads or contrast inspection.
      return Response.json({games,page,hasMore:Boolean(data.next)&&page<200});
    }catch{return Response.json({games:[],error:'Game catalog is unavailable. Try again.'},{status:502});}
  };
}

/** Bounded caches are per server search instance, with no account data or secrets in responses. */
export function createGameSearch(options) {
  const primary=createRawgSearch(options),cache=new Map(),inflight=new Map();
  const catalog=options.catalog??[],fetcher=options.fetcher??fetch;
  const prepared=[...new Map([...catalog,...mobileGames,...Object.values(discovery.snapshots).flatMap(snapshot=>snapshot.games)].map(game=>[game.id,game])).values()].map(withCurrentGameIcon);
  return async function search(query,category='all',collection='all',page=1){
    if(!Number.isSafeInteger(page)||page<1||page>200||collection!=='all'&&!gameCollections.some(item=>item.id===collection))return Response.json({games:[],error:'Invalid catalog.'},{status:400});
    const alias=mobileGames.find(game=>gameNameKey(game.name)===gameNameKey(query)||game.aliases.some(alias=>gameNameKey(alias)===gameNameKey(query)));
    const expanded=alias?.name??expandGameSearch(query,prepared.map(game=>game.name));
    if(collection==='mobile') {
      const words=gameNameKey(alias?.name??query).split(' ').filter(Boolean);
      const games=page===1?mobileGames.filter(game=>(category==='all'||game.category===category)&&words.every(word=>gameNameKey(game.name).includes(word))).map(withCurrentGameIcon):[];
      rememberGameArtwork(games);
      return Response.json({games,page,hasMore:false});
    }
    const selected=gameCollections.find(item=>item.id===collection);
    const localPool=selected?(discovery.snapshots[collection]?.games??[]).map(withCurrentGameIcon):prepared;
    const words=gameNameKey(expanded).split(' ').filter(Boolean);
    const local=[];
    if(query.trim()&&selected?.kind!=='awards')for(const game of localPool) {
      if(words.every(word=>gameNameKey(game.name).includes(word))&&(category==='all'||game.category===category)&&!local.some(item=>item.id===game.id||gameNameKey(item.name)===gameNameKey(game.name)))local.push(game);
    }
    local.sort((a,b)=>Number(gameNameKey(b.name)===gameNameKey(expanded))-Number(gameNameKey(a.name)===gameNameKey(expanded)));
    const localPages=Math.ceil(local.length/24);
    if(page<=localPages) {
      const games=local.slice((page-1)*24,page*24);
      rememberGameArtwork(games);
      // Continuation starts at provider page 1, after every prepared page, so
      // immediate local results never skip the provider's first-page matches.
      return Response.json({games,page,hasMore:page<200});
    }
    const providerPage=page-localPages;
    const localIds=new Set(local.map(game=>game.id)),localNames=new Set(local.map(game=>gameNameKey(game.name)));
    const cacheKey=JSON.stringify([expanded,category,collection,page]);
    const existing=cache.get(cacheKey);
    if(existing&&Date.now()-existing.at<300000)return Response.json(existing.data);
    if(inflight.has(cacheKey))try{return Response.json(await inflight.get(cacheKey));}catch{return Response.json({games:[],error:'Game catalog is unavailable. Try again.'},{status:502});}
    const work=(async()=>{
      const awardCollection=gameCollections.find(item=>item.id===collection&&item.kind==='awards');
      const awardSnapshot=awardCollection&&discovery.snapshots[collection];
      const response=awardSnapshot?Response.json({...awardSnapshot,games:page===1?awardSnapshot.games.filter(game=>!query.trim()||gameNameKey(game.name).includes(gameNameKey(query))):[],hasMore:false})
        :!query.trim()&&category==='all'&&collection==='all'&&options.popularGames
        ?await options.popularGames(page).then(data=>Response.json(data)).catch(()=>Response.json({games:[]},{status:503}))
        :await primary(expanded,category,collection,providerPage);
      let result=response.ok?await response.json():null;
      const meaningful=words.filter(word=>word.length>1&&!/^\d+$/.test(word)&&!['the','of','and','ea','sports','game'].includes(word));
      const relevant=game=>!meaningful.length||meaningful.every(word=>gameNameKey(game.name).includes(word));
      if(result&&collection==='all'&&query.trim())result.games=result.games.filter(relevant);
      const outageLocal=page===1&&!query.trim()&&!result?localPool.filter(game=>category==='all'||game.category===category):[];
      let fallback=[];let steamSucceeded=false;
      if((!result||!result.games.length)&&expanded.length>=2&&collection==='all'&&providerPage===1)try{
        fallback=await searchSteamCatalog(expanded,{fetcher,catalog});steamSucceeded=true;
        fallback=fallback.map(withCurrentGameIcon).filter(game=>(category==='all'||game.category===category)&&relevant(game));
      }catch{/* Prepared and stale catalogs remain usable during an upstream outage. */}
      const games=[];
      for(const game of [...(result?.games??[]),...fallback,...outageLocal])if(!localIds.has(game.id)&&!localNames.has(gameNameKey(game.name))&&!games.some(item=>item.id===game.id||gameNameKey(item.name)===gameNameKey(game.name)))games.push(game);
      if(query.trim())games.sort((a,b)=>Number(gameNameKey(b.name)===gameNameKey(expanded))-Number(gameNameKey(a.name)===gameNameKey(expanded)));
      if(!games.length&&!result&&!steamSucceeded){if(existing&&Date.now()-existing.at<1800000)return existing.data;throw Error('Search providers unavailable');}
      result={games,page,hasMore:Boolean(result?.hasMore)&&page<200};
      rememberGameArtwork(games);
      if(cache.size>=120)cache.delete(cache.keys().next().value);
      cache.set(cacheKey,{at:Date.now(),data:result});return result;
    })();
    inflight.set(cacheKey,work);
    try{return Response.json(await work);}catch{return Response.json({games:[],error:'Game catalog is unavailable. Try again.'},{status:502});}
    finally{inflight.delete(cacheKey);}
  };
}
