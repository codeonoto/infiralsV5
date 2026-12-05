import {readRequestBytes,RequestBodyError} from "@/lib/security/request-body.mjs";
import {managesAllGames,canManageGame} from "@/lib/esports/studio-permissions.mjs";
import { storeEsportsImage } from "@/lib/esports/media-storage";
import { grantUploadedMedia } from "@/lib/esports/media-upload-access";
import sharp from "sharp";
import { studioActor,studioRepository } from "@/lib/esports/studio-server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { StudioError } from "@/lib/esports/studio-repository.mjs";
import { studioImageViews,validStudioImageSettings,type StudioImageKind } from "@/lib/esports/studio-artwork";
import {withAutomationStore} from '@/lib/esports/automation-server';
import { renderStudioImage } from "@/lib/esports/studio-image-render";
import { localPilotRepository } from "@/lib/esports/staged-event-server";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers});
export async function POST(request:Request){
  if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return reply({error:"Not available."},404);
  if(!studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development"))return reply({error:"Request origin not allowed."},403);
  const actor=await studioActor(request),repo=studioRepository();if(!actor)return reply({error:"Sign in to upload images."},401);if(!repo)return reply({error:"Storage is unavailable."},503);
  try{
    const event=new URL(request.url).searchParams.get("event")??"";
    const shared=["newsroom","rankings"].includes(event),game=new URL(request.url).searchParams.get("game")??"";
    if(!/^[a-z0-9-]{3,96}$/.test(event))return reply({error:"Event access required."},403);
    const publication=shared?null:await localPilotRepository()?.registeredEvent(event);
    if(publication?.deleted_at)return reply({error:"Event access required."},403);
    const canonical=shared||publication?null:await withAutomationStore(store=>store.record(event));
    const access=await repo.authorization(actor,shared?undefined:event,publication?.game??canonical?.game);
    if(shared&&!managesAllGames(access.role)&&!canManageGame({role:access.role,game_ids:access.gameIds},game))return reply({error:"Event access required."},403);
    if(Number(request.headers.get("content-length")??0)>9*1024*1024)return reply({error:"Choose an image under 8 MB."},413);
    const bytes=await readRequestBytes(request,9*1024*1024);
    const form=await new Request(request.url,{method:"POST",headers:{"Content-Type":request.headers.get("content-type")??""},body:bytes}).formData(),file=form.get("image");
    if(!(file instanceof File)||file.size>8*1024*1024)return reply({error:"Choose an image under 8 MB."},400);
    const input=Buffer.from(await file.arrayBuffer()),image=sharp(input,{limitInputPixels:40000000});
    const meta=await image.metadata();if(!["png","jpeg","webp"].includes(meta.format??"")||meta.pages&&meta.pages>1)return reply({error:"Choose a still PNG, JPG or WebP image."},400);
    const original=await image.rotate().resize({width:2000,height:2000,fit:"inside",withoutEnlargement:true}).webp({quality:94}).toBuffer();
    const store=async (bytes:Buffer)=>{const src=await storeEsportsImage(bytes);grantUploadedMedia(actor,src.split("/").pop()!);return src;};
    const raw=form.get("adjustments");
    if(raw!==null){
      if(typeof raw!=="string"||raw.length>4096)return reply({error:"Choose valid image adjustments."},400);
      const config=JSON.parse(raw),kind=config?.kind as StudioImageKind,views=studioImageViews[kind];
      if(!Array.isArray(views)||!config.views||typeof config.views!=="object"||views.some(view=>!validStudioImageSettings(config.views[view.id])))return reply({error:"Choose valid image adjustments."},400);
      const rendered=await Promise.all(views.map(async view=>({id:view.id,output:await renderStudioImage(original,view,config.views[view.id])})));
      const source=await store(original),variants=Object.fromEntries(await Promise.all(rendered.map(async view=>[view.id,await store(view.output)])));
      return reply({src:variants[views[0].id],source,variants,format:"webp"});
    }
    const src=await store(original);
    return reply({src,source:src,bytes:original.length,format:"webp"});
  }catch(e){if(e instanceof RequestBodyError)return reply({error:"Choose an image under 8 MB."},e.status);if(e instanceof StudioError)return reply({error:"Event access required."},403);return reply({error:"The image could not be uploaded. Check the file and try again."},400);}
}
