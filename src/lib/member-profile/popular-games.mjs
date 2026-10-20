import discovery from '../../content/profile-discovery-catalog.json' with {type:'json'};
import {steamDetailsGame} from './game-metadata.mjs';
import {steamGame} from './steam-library.mjs';
import {withCurrentGameIcon} from './current-game-icons.mjs';

/** Steam Charts ranks games by players, never downloads. Software/DLC are excluded. */
/** @param {{fetcher?:typeof fetch,catalog?:Array<any>,useSnapshot?:boolean}} [options] */
export function createPopularGames({fetcher=fetch,catalog=[],useSnapshot=true}={}){
  const pages=new Map(),pending=new Map();
  const seed=discovery.snapshots.all;
  if(useSnapshot&&seed.rankingSource==='steam-most-played')pages.set(1,{at:Date.parse(seed.rankedAt),data:seed});
  let chart;
  const read=async url=>{const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(3000),next:{revalidate:3600}});if(!response.ok)throw Error('Charts unavailable');return response.json();};
  return async function popular(page=1){
    const cached=pages.get(page);if(cached&&Date.now()-cached.at<3600000)return cached.data;
    if(pending.has(page))return pending.get(page);
    const work=(async()=>{
      try{
        if(!chart||Date.now()-chart.at>3600000){const data=await read('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');if(!Array.isArray(data.response?.ranks))throw Error('Invalid charts');chart={at:Date.now(),ranks:data.response.ranks};}
        const ranked=chart.ranks.slice((page-1)*24,page*24);
        const known=[...catalog,...seed.games];
        const results=[];let cursor=0;
        await Promise.all(Array.from({length:Math.min(6,ranked.length)},async()=>{
          while(cursor<ranked.length){const item=ranked[cursor++];try{
            const details=await read(`https://store.steampowered.com/api/appdetails?appids=${item.appid}&l=english`);
            if(!details[item.appid]?.success)continue;
            const app=details[item.appid].data;
            if(app.genres?.some(genre=>Number(genre.id)>=51&&Number(genre.id)<=60))continue;
            const game=steamDetailsGame(item.appid,app,known);if(!game)continue;
            results.push({appid:item.appid,game,rank:item.rank});
          }catch{/* One unavailable or region-restricted app does not hide the chart. */}}
        }));
        if(!results.length)throw Error('Chart games unavailable');
        try{
          const input={ids:results.map(item=>({appid:item.appid})),context:{language:'english',country_code:'US'},data_request:{include_tag_count:20}};
          const tags=await read('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json='+encodeURIComponent(JSON.stringify(input)));
          for(const item of results){const store=tags.response?.store_items?.find(game=>game.appid===item.appid);if(store){const classified=steamGame({appid:item.appid,name:item.game.name},store,[item.game]);item.game={...item.game,...classified,art:item.game.art,description:item.game.description};}}
        }catch{/* Store genre metadata remains available when tag lookup is unavailable. */}
        const data={games:results.sort((a,b)=>a.rank-b.rank).map(item=>withCurrentGameIcon({...item.game,popularityRank:item.rank})),page,hasMore:page*24<chart.ranks.length,rankingSource:'steam-most-played',rankedAt:new Date().toISOString()};
        pages.set(page,{at:Date.now(),data});return data;
      }catch{
        if(cached)return cached.data;
        if(page===1&&seed.rankingSource==='steam-most-played')return seed;
        throw Error('Popular games unavailable');
      }
    })();pending.set(page,work);try{return await work;}finally{pending.delete(page);}
  };
}
