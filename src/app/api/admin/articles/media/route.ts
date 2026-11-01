import {listMediaLibrary} from "@/lib/admin/article-media-library";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import {studioOriginAllowed} from "@/lib/esports/studio-origin";

export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});

/** Same-origin admin read: authenticated GETs do not send Origin, so validate it only when present. */
function requestOriginAllowed(request:Request){
  if(request.headers.get("sec-fetch-site")==="cross-site")return false;
  const origin=request.headers.get("origin");
  return !origin||studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development");
}

export async function GET(request:Request){
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))return reply({error:"Not allowed."},403);
  if(!requestOriginAllowed(request))return reply({error:"Request origin not allowed."},403);
  try{return reply({items:await listMediaLibrary(identity)});}
  catch{return reply({error:"The media library could not be loaded. Try again."},500);}
}
