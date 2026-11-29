import {isPublishedCompetitionMedia,publishedEsportsMediaNames} from "@/lib/esports/published-media";
import {studioAccess,studioActor} from "@/lib/esports/studio-server";
import {canPreviewUploadedMedia} from "@/lib/esports/media-upload-access";
import { esportsMediaName,readEsportsImage } from "@/lib/esports/media-storage";
export async function GET(request:Request,{params}:{params:Promise<{asset:string}>}){
  if(process.env.NODE_ENV!=="development"?process.env.ESPORTS_STUDIO_ENABLED!=="true":!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(request.headers.get("host")??""))return new Response(null,{status:404});
  const {asset}=await params;if(!esportsMediaName.test(asset))return new Response(null,{status:404});
  let published=false;
  try{published=(await publishedEsportsMediaNames()).has(asset)||await isPublishedCompetitionMedia(asset);}catch{if(process.env.NODE_ENV!=="development")return new Response(null,{status:503});}
  if(!published&&process.env.NODE_ENV!=="development"){const access=await studioAccess();if(access.state!=="ready")return new Response(null,{status:404});if(access.role!=="owner"&&!JSON.stringify(access.records).includes(asset)){const actor=await studioActor(request);if(!actor||!canPreviewUploadedMedia(actor,asset))return new Response(null,{status:404});}}
  try{const body=await readEsportsImage(asset);if(!body)return new Response(null,{status:404});return new Response(new Uint8Array(body),{headers:{"Content-Type":asset.endsWith(".svg")?"image/svg+xml":asset.endsWith(".png")?"image/png":asset.endsWith(".jpg")?"image/jpeg":"image/webp","Cache-Control":published?"public, max-age=31536000, immutable":"private, no-store","Content-Security-Policy":"default-src 'none'; sandbox","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"}});}catch{return new Response(null,{status:404});}
}
