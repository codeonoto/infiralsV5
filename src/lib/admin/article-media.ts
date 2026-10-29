import {createClient} from "@supabase/supabase-js";
import {createHash} from "node:crypto";
import sharp from "sharp";
import type {WorkspaceCommand} from "./article-workspace";

export const articleMediaAsset=/^[a-f0-9]{64}\.(webp|png|jpeg|avif)$/;
function bucket(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
  if(!url||!key)throw Error("ARTICLE_MEDIA_NOT_CONFIGURED");
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}).storage.from("article-media");
}
export async function storeArticleImage(bytes:Buffer){
  if(!bytes.length||bytes.length>15*1024*1024)throw Error("ARTICLE_IMAGE_TOO_LARGE");
  const metadata=await sharp(bytes,{limitInputPixels:40000000}).metadata();
  if(!metadata.format||!["webp","png","jpeg","avif","heif"].includes(metadata.format)||!metadata.width||!metadata.height||metadata.width*metadata.height>40000000)throw Error("ARTICLE_IMAGE_INVALID");
  const extension=metadata.format==="heif"?"avif":metadata.format;
  const name=createHash("sha256").update(bytes).digest("hex")+"."+extension,storage=bucket();
  const {error}=await storage.upload(name,bytes,{contentType:`image/${extension}`,upsert:false,cacheControl:"31536000"});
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
export async function normalizeArticleUploads(command:WorkspaceCommand){
  if(!process.env.ARTICLE_DATABASE_URL)return command;
  const memo=new Map<string,Promise<string>>();
  return mapArticleMedia(command,src=>{
    if(!src.startsWith("data:image/"))return Promise.resolve(src);
    if(!memo.has(src))memo.set(src,storeArticleImage(Buffer.from(src.slice(src.indexOf(",")+1),"base64")));
    return memo.get(src)!;
  });
}
export function hasMediaReference(value:unknown,src:string):boolean{
  if(typeof value==="string")return value===src;
  if(Array.isArray(value))return value.some(item=>hasMediaReference(item,src));
  return !!value&&typeof value==="object"&&Object.values(value).some(item=>hasMediaReference(item,src));
}
