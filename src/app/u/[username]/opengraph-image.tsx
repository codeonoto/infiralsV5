/* eslint-disable @next/next/no-img-element -- ImageResponse renders image bytes, not browser image elements. */
import sharp from "sharp";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {profileShareImageId} from "@/lib/member-profile/share-image-version.mjs";
import {ImageResponse} from "next/og";
import {publicPage} from "@/lib/member-profile/public-page";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const alt="INFIRALS member profile";
export const size={width:600,height:600};
export const contentType="image/png";
export async function generateImageMetadata({params}:{params:{username:string}|Promise<{username:string}>}){
 const {username}=(await params)??{};if(typeof username!=="string"||!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username))return [];
 const {value}=await publicPage(username);return value?[{id:profileShareImageId(value),size,contentType,alt:`${value.displayName}'s INFIRALS profile`}]:[];
}
export default async function ProfileImage({params}:{params:Promise<{username:string}>}){
 const {username}=await params;
 if(!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username))return new Response(null,{status:404});
 const {value,status}=await publicPage(username);
 if(!value)return new Response(null,{status:status===404?404:503,headers:{"Cache-Control":"no-store"}});
 let avatar:string|undefined;
 if(value.avatarURL && /^\/(?:api\/profile-media\/[0-9a-f-]{36}|assets\/accounts\/block-avatars\/[a-z_]+\.png)$/.test(value.avatarURL)){
  try{const response=await fetch(new URL(value.avatarURL,"https://infirals.in"),{redirect:"error",signal:AbortSignal.timeout(4000),cache:"no-store"});const mime=response.headers.get("content-type")??"";if(response.ok&&/^image\/(png|jpeg|webp)/.test(mime)&&Number(response.headers.get("content-length")??0)<2_000_000){const buffer=await response.arrayBuffer();if(buffer.byteLength<2_000_000){const png=await sharp(Buffer.from(buffer),{limitInputPixels:40_000_000}).rotate().resize(600,600,{fit:"cover"}).png().toBuffer();avatar=`data:image/png;base64,${png.toString("base64")}`;}}}catch{/* The shared brand image remains available when profile media is unavailable. */}
 }
 if(!avatar){
  const logo=await readFile(path.join(process.cwd(),"public/assets/brand/infirals-icon.png"));
  avatar=`data:image/png;base64,${logo.toString("base64")}`;
 }
 return new ImageResponse(<div style={{display:"flex",width:"100%",height:"100%",background:"#fff000"}}><img src={avatar} alt="" width={600} height={600} style={{objectFit:"cover"}}/></div>,{...size,headers:{"Cache-Control":"no-store"}});
}
