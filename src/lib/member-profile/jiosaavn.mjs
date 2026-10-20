// Local backend adapter for JioSaavn. No shared wrapper or user credentials.
import {localJioSaavnFetch} from './jiosaavn-backend.mjs';
const base='https://www.jiosaavn.com/';
const idPattern=/^[A-Za-z0-9_-]{3,64}$/;
export class JioSaavnError extends Error {constructor(code,status=502,retryAfter){super(code);this.status=status;if(retryAfter)this.retryAfter=retryAfter;}}
const requestStores=new WeakMap();
function storeFor(fetcher) {
  if(!requestStores.has(fetcher))requestStores.set(fetcher,{cache:new Map(),pending:new Map(),retryAt:0});
  return requestStores.get(fetcher);
}
function safeURL(value,domain) {
  try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&(url.hostname===domain||url.hostname.endsWith('.'+domain))?url.href:null;}catch{return null;}
}
function text(value){return String(value??'').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#039;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').slice(0,300);}
function image(item){return [...(Array.isArray(item.image)?item.image:[])].reverse().map(entry=>safeURL(entry.url,'saavncdn.com')).find(Boolean)??null;}
function audio(item){return [...(Array.isArray(item.downloadUrl)?item.downloadUrl:[])].reverse().map(entry=>safeURL(entry.url,'saavncdn.com')).find(Boolean)??null;}
export function playableJioSaavnTrack(item){return Boolean(item&&idPattern.test(item.id)&&audio(item));}
function summary(item,kind) {
  return {id:String(item.id),kind,title:text(item.name),artist:kind==='jiosaavn_track'?text(item.artists?.primary?.map(artist=>artist.name).join(', ')??''):'',artwork:image(item),url:safeURL(item.url,'jiosaavn.com'),...(kind==='jiosaavn_playlist'?{trackCount:Number(item.songCount)||0}:{src:audio(item),duration:Math.max(0,Number(item.duration)||0)})};
}
async function request(path,fetcher=localJioSaavnFetch) {
  const store=storeFor(fetcher),now=Date.now(),cached=store.cache.get(path);
  if(cached?.expires>now)return cached.data;
  if(store.pending.has(path))return store.pending.get(path);
  if(store.retryAt>now)throw new JioSaavnError('RATE_LIMITED',429,Math.ceil((store.retryAt-now)/1000));
  const work=(async()=>{
    const response=await fetcher(new URL(path,base),{signal:AbortSignal.timeout(12000),next:{revalidate:180}});
    if(response.status===429) {
      const header=response.headers.get('retry-after');
      const seconds=Number(header)||Math.ceil((Date.parse(header)-Date.now())/1000)||60;
      const retryAfter=Math.max(1,Math.min(900,seconds));
      store.retryAt=Date.now()+retryAfter*1000;
      throw new JioSaavnError('RATE_LIMITED',429,retryAfter);
    }
    if(!response.ok)throw new JioSaavnError(response.status===404?'NOT_FOUND':'UNAVAILABLE',response.status===404?404:502);
    const result=await response.json();
    if(!result.success||!result.data)throw new JioSaavnError('UNAVAILABLE');
    if(store.cache.size>=128)store.cache.delete(store.cache.keys().next().value);
    store.cache.set(path,{data:result.data,expires:Date.now()+180000});
    return result.data;
  })();
  store.pending.set(path,work);
  try{return await work;}finally{store.pending.delete(path);}
}
export async function searchJioSaavn(query,type='track',fetcher=localJioSaavnFetch) {
  if(typeof query!=='string'||query.trim().length<2||query.length>100||!['track','playlist'].includes(type))throw new JioSaavnError('INVALID_QUERY',400);
  const data=await request(`search/${type==='playlist'?'playlists':'songs'}?query=${encodeURIComponent(query.trim().replace(/\s+/g,' ').toLowerCase())}&limit=12`,fetcher);
  if(!Array.isArray(data.results))throw new JioSaavnError('UNAVAILABLE');
  return data.results.filter(item=>idPattern.test(item.id)&&(type==='playlist'||playableJioSaavnTrack(item))).slice(0,12).map(item=>summary(item,type==='playlist'?'jiosaavn_playlist':'jiosaavn_track'));
}
export async function getJioSaavnSelection(kind,id,fetcher=localJioSaavnFetch) {
  if(!['jiosaavn_track','jiosaavn_playlist'].includes(kind)||!idPattern.test(id))throw new JioSaavnError('INVALID_SELECTION',400);
  const playlist=kind==='jiosaavn_playlist';
  const data=await request(playlist?`playlists?id=${encodeURIComponent(id)}&limit=100&page=0`:`songs?ids=${encodeURIComponent(id)}`,fetcher);
  const item=playlist?data:data[0];
  if(!item||!idPattern.test(item.id))throw new JioSaavnError('NOT_PLAYABLE',422);
  if(playlist&&Number(item.songCount)>100)throw new JioSaavnError('PLAYLIST_TOO_LARGE',422);
  const tracks=(playlist?item.songs??[]:[item]).filter(playableJioSaavnTrack);
  if(!tracks.length)throw new JioSaavnError('NOT_PLAYABLE',422);
  return {...summary(item,kind),tracks:tracks.map(track=>summary(track,'jiosaavn_track'))};
}
