import {gameNameKey} from './game-catalog.mjs';
import {iconContrast} from './game-icon-contrast.mjs';

/** Only exact title matches and SteamGridDB's own static image CDN are accepted. */
export async function findGameIcon(name,key,fetcher=fetch) {
  if(!key)return null;
  const read=async path=>{
    const response=await fetcher('https://www.steamgriddb.com/api/v2/'+path,{
      headers:{Authorization:`Bearer ${key}`},redirect:'error',signal:AbortSignal.timeout(3000),next:{revalidate:3600},
    });
    if(!response.ok)throw Error('Icon unavailable');
    const value=await response.json();return Array.isArray(value.data)?value.data:[];
  };
  try {
    const matches=await read('search/autocomplete/'+encodeURIComponent(name));
    const match=matches.find(game=>Number.isSafeInteger(game.id)&&game.id>0&&typeof game.name==='string'&&gameNameKey(game.name)===gameNameKey(name));
    if(!match)return null;
    const images=await read(`icons/game/${match.id}`);
    const uploaded=image=>Number(image.uploaded??image.created_at??image.id)||0;
    const candidates=images.filter(image=>!image.nsfw&&!image.humor&&!image.is_animated&&image.width>0&&image.width===image.height&&typeof image.url==='string'&&/^https:\/\/cdn2?\.steamgriddb\.com\/icon\//.test(image.url)&&/\.png$/i.test(image.url))
      // Keep original PNG bytes/alpha and prefer a native image large enough for retina displays.
      .sort((a,b)=>Number(/\.png$/i.test(b.url))-Number(/\.png$/i.test(a.url))
        ||Number(b.width>=128)-Number(a.width>=128)
        ||uploaded(b)-uploaded(a)||(b.style==='official')-(a.style==='official')
        ||Math.min(b.width,512)-Math.min(a.width,512)||(b.score??0)-(a.score??0));
    const inspected=await Promise.all(candidates.slice(0,4).map(async image=>{
      try {
        const response=await fetcher(image.url,{redirect:'error',signal:AbortSignal.timeout(2500),next:{revalidate:86400}});
        if(!response.ok||!response.headers.get('content-type')?.startsWith('image/')||Number(response.headers.get('content-length'))>8000000)return {image,contrast:null};
        const bytes=Buffer.from(await response.arrayBuffer());
        if(bytes.length>8000000)return {image,contrast:null};
        return {image,contrast:await iconContrast(bytes)};
      }catch{return {image,contrast:null};}
    }));
    // Reject white-only variants on the light profile; retain the newest readable source.
    const image=inspected.find(item=>item.contrast!==null&&item.contrast>=.3)?.image??inspected.find(item=>item.contrast===null)?.image;
    if(image)return image.url;
  } catch { /* An unavailable logo must not make game search fail. */ }
  return null;
}
