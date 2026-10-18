/* eslint-disable @next/next/no-img-element -- ImageResponse renders image bytes, not browser image elements. */
import sharp from "sharp";
import {profileShareImageId} from "@/lib/member-profile/share-image-version.mjs";
import {ImageResponse} from "next/og";
import {publicPage} from "@/lib/member-profile/public-page";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const alt="INFIRALS member profile";
export const size={width:1200,height:630};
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
  try{const response=await fetch(new URL(value.avatarURL,"https://infirals.in"),{redirect:"error",signal:AbortSignal.timeout(4000),cache:"no-store"});const mime=response.headers.get("content-type")??"";if(response.ok&&/^image\/(png|jpeg|webp)/.test(mime)&&Number(response.headers.get("content-length")??0)<2_000_000){const buffer=await response.arrayBuffer();if(buffer.byteLength<2_000_000){const png=await sharp(Buffer.from(buffer),{limitInputPixels:40_000_000}).rotate().resize(256,256,{fit:"cover"}).png().toBuffer();avatar=`data:image/png;base64,${png.toString("base64")}`;}}}catch{/* Initials remain available when media delivery is unavailable. */}
 }
 const name=value.displayName.slice(0,60),bio=(value.bio.trim().replace(/\s+/g," ")||"Games, favorites and connections. Explore my corner of the INFIRALS community.").slice(0,190);
 return new ImageResponse(<div style={{display:"flex",position:"relative",width:"100%",height:"100%",padding:58,background:"#151a17",color:"#fff9e8",fontFamily:"sans-serif"}}><div style={{position:"absolute",right:-80,top:-140,width:650,height:850,borderRadius:350,background:"#2b352b",transform:"rotate(24deg)"}}/><div style={{display:"flex",flexDirection:"column",width:760,position:"relative"}}><div style={{display:"flex",alignItems:"center",gap:14,fontSize:23,letterSpacing:5,fontWeight:700,color:"#f5dc6a"}}>INFIRALS<span style={{fontSize:14,letterSpacing:2,color:"#b3bdac"}}>MEMBER PROFILE</span></div><div style={{display:"flex",fontSize:66,fontWeight:700,lineHeight:1.08,marginTop:65,maxWidth:730}}>{name}</div><div style={{display:"flex",fontSize:25,color:"#f5dc6a",marginTop:16}}>@{value.username}</div><div style={{display:"flex",fontSize:24,lineHeight:1.5,color:"#c9d0c2",marginTop:25,maxWidth:690}}>{bio}</div><div style={{display:"flex",marginTop:"auto",fontSize:18,color:"#c9d0c2"}}>infirals.in/u/{value.username}</div></div><div style={{display:"flex",position:"absolute",right:62,top:181,width:238,height:238,padding:10,borderRadius:120,border:"2px solid #f5dc6a",background:"#202920",alignItems:"center",justifyContent:"center"}}>{avatar?<img src={avatar} alt="" width={214} height={214} style={{borderRadius:110,objectFit:"cover"}}/>:<span style={{fontSize:90,fontWeight:700,color:"#f5dc6a"}}>{name.slice(0,2).toUpperCase()}</span>}</div></div>,{...size,headers:{"Cache-Control":"no-store"}});
}
