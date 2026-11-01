import "server-only";
import {readEsportsLogoAsset} from "@/lib/esports/team-directory";
import {storeArticleImage} from "./article-media";

/**
 * Team rows keep the esports studio logo path while the editor is open so the picker
 * can preview it. On save (production storage only) the bytes are copied into the
 * article media bucket, which keeps published articles independent of studio events.
 * Unknown or unreadable logos keep their original value instead of breaking the save.
 */
const esportsLogoSrc=/^\/dev\/esports-(?:studio-media|artwork)\//;
function mapLogos<T>(value:T,replace:(src:string)=>Promise<string>):Promise<T>{
  if(typeof value==="string")return replace(value) as Promise<T>;
  if(Array.isArray(value))return Promise.all(value.map(item=>mapLogos(item,replace))) as Promise<T>;
  if(value&&typeof value==="object"){
    return (async()=>{
      const entries=await Promise.all(Object.entries(value as Record<string,unknown>).map(async([key,item])=>[key,await mapLogos(item,replace)] as const));
      return Object.fromEntries(entries) as T;
    })();
  }
  return Promise.resolve(value);
}
export async function copyArticleTeamLogos<T>(value:T):Promise<T>{
  if(!process.env.ARTICLE_DATABASE_URL)return value;
  const memo=new Map<string,Promise<string>>();
  return mapLogos(value,src=>{
    if(!esportsLogoSrc.test(src))return Promise.resolve(src);
    if(!memo.has(src))memo.set(src,(async()=>{
      try{
        const asset=await readEsportsLogoAsset(src);
        if(!asset)return src;
        return await storeArticleImage(asset.bytes);
      }catch{return src;}
    })());
    return memo.get(src)!;
  });
}
