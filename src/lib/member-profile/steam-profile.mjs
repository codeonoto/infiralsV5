import 'server-only';

const values=new Map(),pending=new Map();
const decode=value=>value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(match,entity)=>{
  if(entity[0]!=='#')return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[entity.toLowerCase()]??match;
  const code=entity[1].toLowerCase()==='x'?parseInt(entity.slice(2),16):Number(entity.slice(1));
  return code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):'';
});
export function createSteamProfile({fetcher=fetch,now=Date.now,cache=values,inflight=pending}={}) {
  return async function read(url) {
    const id=/^https:\/\/steamcommunity\.com\/profiles\/(\d{17})\/?$/.exec(url??'')?.[1];
    if(!id)return {};
    if(cache.get(id)?.expires>now())return cache.get(id).value;
    if(inflight.has(id))return inflight.get(id);
    const work=(async()=>{
      let value={displayName:'Steam account'},success=false;
      try {
        const response=await fetcher(`https://steamcommunity.com/profiles/${id}/?xml=1`,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000)});
        if(!response.ok)throw Error('Unavailable');
        const xml=await response.text();
        if(xml.length>131072||!xml.includes(`<steamID64>${id}</steamID64>`))throw Error('Invalid profile');
        const raw=/<steamID>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([^<]*))<\/steamID>/.exec(xml);
        const name=(raw?.[1]??decode(raw?.[2]??'')).trim().replace(/[\u0000-\u001f\u007f-\u009f]/g,'');
        if(!name)throw Error('Missing name');
        value={displayName:Array.from(name).slice(0,60).join('')};success=true;
      } catch { /* Public-name lookup must never prevent account linking or profile loading. */ }
      if(cache.size>=256)cache.delete(cache.keys().next().value);
      cache.set(id,{value,expires:now()+(success?900000:60000)});
      return value;
    })();
    inflight.set(id,work);
    try{return await work;}finally{inflight.delete(id);}
  };
}
export const steamProfile=createSteamProfile();
