import {createClient} from "@supabase/supabase-js";
import {createHash} from "node:crypto";
import sharp from "sharp";
import {altFromImageName} from "./article-editor-model";
import type {WorkspaceCommand} from "./article-workspace";

export const articleMediaAsset=/^[a-f0-9]{64}\.(webp|png|jpeg|avif)$/;
const articleImageMaxEdge=2400;
const articleImageQuality=86;
/** Normalise every article upload to a size-capped WebP buffer. */
export async function webpArticleImage(bytes:Buffer){
  return sharp(bytes,{limitInputPixels:40000000})
    .rotate()
    .resize({width:articleImageMaxEdge,height:articleImageMaxEdge,fit:"inside",withoutEnlargement:true})
    .webp({quality:articleImageQuality,effort:4})
    .toBuffer();
}
function bucket(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
  if(!url||!key)throw Error("ARTICLE_MEDIA_NOT_CONFIGURED");
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}).storage.from("article-media");
}
export async function storeArticleImage(bytes:Buffer){
  if(!bytes.length||bytes.length>15*1024*1024)throw Error("ARTICLE_IMAGE_TOO_LARGE");
  const metadata=await sharp(bytes,{limitInputPixels:40000000}).metadata();
  if(!metadata.format||!["webp","png","jpeg","avif","heif"].includes(metadata.format)||!metadata.width||!metadata.height||metadata.width*metadata.height>40000000)throw Error("ARTICLE_IMAGE_INVALID");
  const output=await webpArticleImage(bytes);
  if(!output.length||output.length>15*1024*1024)throw Error("ARTICLE_IMAGE_TOO_LARGE");
  const name=createHash("sha256").update(output).digest("hex")+".webp",storage=bucket();
  const {error}=await storage.upload(name,output,{contentType:"image/webp",upsert:false,cacheControl:"31536000"});
  if(error){const existing=await storage.download(name);if(existing.error||!existing.data||createHash("sha256").update(Buffer.from(await existing.data.arrayBuffer())).digest("hex")!==name.split(".")[0])throw Error("ARTICLE_IMAGE_UPLOAD_FAILED");}
  return `/article-media/${name}`;
}
export async function downloadArticleImage(name:string){
  if(!articleMediaAsset.test(name))throw Error("ARTICLE_IMAGE_INVALID");
  const {data,error}=await bucket().download(name);if(error||!data)throw Error("ARTICLE_IMAGE_UNAVAILABLE");
  return new Uint8Array(await data.arrayBuffer());
}
export async function mapArticleMedia<T>(value:T,convert:(src:string)=>Promise<string>):Promise<T>{
  if(typeof value==="string"&&(/^(\/assets\/|\/images\/|data:image\/)/.test(value)))return await convert(value) as T;
  if(Array.isArray(value))return await Promise.all(value.map(item=>mapArticleMedia(item,convert))) as T;
  if(value&&typeof value==="object"){const result:Record<string,unknown>={};for(const [key,item] of Object.entries(value))result[key]=await mapArticleMedia(item,convert);return result as T;}
  return value;
}
const dataUrlImage=/^data:image\/(?:png|jpe?g|avif|webp);base64,/i;
const convertedUploads=new Map<string,Promise<string>>();
function memoizedConversion(src:string,convert:()=>Promise<string>){
  const cached=convertedUploads.get(src);
  if(cached)return cached;
  const task=convert().catch(()=>src);
  convertedUploads.set(src,task);
  if(convertedUploads.size>12)convertedUploads.delete(convertedUploads.keys().next().value!);
  return task;
}
/** Data URLs saved in the file workspace become WebP too; already-WebP uploads are left alone. */
async function webpDataUrl(src:string){
  if(/^data:image\/webp;base64,/i.test(src))return src;
  const bytes=Buffer.from(src.slice(src.indexOf(",")+1),"base64");
  const output=await webpArticleImage(bytes);
  return `data:image/webp;base64,${output.toString("base64")}`;
}
export async function normalizeArticleUploads(command:WorkspaceCommand){
  const memo=new Map<string,Promise<string>>();
  return mapArticleMedia(command,src=>{
    if(!dataUrlImage.test(src))return Promise.resolve(src);
    if(!memo.has(src))memo.set(src,memoizedConversion(src,()=>process.env.ARTICLE_DATABASE_URL
      ?storeArticleImage(Buffer.from(src.slice(src.indexOf(",")+1),"base64"))
      :webpDataUrl(src)));
    return memo.get(src)!;
  });
}
export function hasMediaReference(value:unknown,src:string):boolean{
  if(typeof value==="string")return value===src;
  if(Array.isArray(value))return value.some(item=>hasMediaReference(item,src));
  return !!value&&typeof value==="object"&&Object.values(value).some(item=>hasMediaReference(item,src));
}
/** True when durable `/article-media/` storage is configured for this instance. */
export function articleMediaStorageConfigured(){return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.SUPABASE_SECRET_KEY);}
export type StoredArticleMedia={name:string;src:string;alt:string};
/**
 * Objects already stored in the Supabase `article-media` bucket, newest first.
 * Returns an empty list when storage is not configured or the bucket is unreachable:
 * the media library still lists bundled and draft-referenced images.
 */
export async function listStoredArticleMedia(limit=800):Promise<StoredArticleMedia[]>{
  if(!articleMediaStorageConfigured())return [];
  try{
    const {data,error}=await bucket().list("",{limit,sortBy:{column:"name",order:"asc"}});
    if(error||!data)return [];
    return data
      .filter(item=>articleMediaAsset.test(item.name))
      .map(item=>({name:item.name,src:`/article-media/${item.name}`,alt:altFromImageName(item.name)}));
  }catch{return [];}
}
