import 'server-only';
import sharp from 'sharp';

/** Only public raster CDNs. Protected profile media retains its own route. */
export function posterArtworkURL(input) {
  try {
    if(typeof input!=='string'||input.length>2048)return null;
    const u=new URL(input);
    if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash)return null;
    const raster=/\.(png|webp|jpe?g|avif)$/i.test(u.pathname);
    const allowed=(['cdn.steamgriddb.com','cdn2.steamgriddb.com'].includes(u.hostname)&&/^\/(icon|grid|hero|logo)\/[a-z0-9_-]+\.(png|webp|jpe?g)$/i.test(u.pathname))
      ||(['c.saavncdn.com','c1.saavncdn.com','i1.sndcdn.com','i2.sndcdn.com','media.rawg.io','images.igdb.com','shared.steamstatic.com','cdn.akamai.steamstatic.com','cdn.cloudflare.steamstatic.com'].includes(u.hostname)&&raster);
    return allowed?u.href:null;
  } catch { return null; }
}
export async function publicPosterArtwork(input,fetcher=fetch) {
  const url=posterArtworkURL(input);
  if(!url)throw new Error('ARTWORK_NOT_ALLOWED');
  const response=await fetcher(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(10000),next:{revalidate:3600}});
  if(!response.ok||!/^image\/(png|webp|jpeg|avif)(?:;|$)/i.test(response.headers.get('content-type')??''))throw new Error('ARTWORK_UNAVAILABLE');
  const maximum=5*1024*1024;
  if(Number(response.headers.get('content-length'))>maximum||!response.body)throw new Error('ARTWORK_TOO_LARGE');
  const reader=response.body.getReader(),parts=[];let size=0;
  try { while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>maximum)throw new Error('ARTWORK_TOO_LARGE');parts.push(value);} }
  finally {await reader.cancel().catch(()=>{});}
  const image=sharp(Buffer.concat(parts),{limitInputPixels:16000000,animated:false});
  if(((await image.metadata()).pages??1)>1)throw new Error('ARTWORK_UNAVAILABLE');
  return image.rotate().resize({width:1024,height:1024,fit:'inside',withoutEnlargement:true}).png().toBuffer();
}
