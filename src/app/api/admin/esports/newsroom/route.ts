import { studioActor,studioRepository } from "@/lib/esports/studio-server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { newsroomErrors } from "@/lib/esports/newsroom";
import { StudioError } from "@/lib/esports/studio-repository.mjs";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers});
function failure(error:unknown){const code=error instanceof StudioError?error.code:"UNAVAILABLE";return reply({error:code==="CONFLICT"?"News changed in another session. Export your draft, then reload before saving.":code==="FORBIDDEN"?"You do not have permission for this action.":code==="INVALID_EVENT"?"Choose an available event for the selected game.":"Newsroom is unavailable. Try again."},code==="FORBIDDEN"?403:code==="CONFLICT"?409:code==="INVALID_EVENT"?400:503);}
export async function GET(request:Request){
 if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return reply({error:"Not available."},404);
 const actor=await studioActor(request),repo=studioRepository();if(!actor)return reply({error:"Sign in to continue."},401);if(!repo)return reply({error:"Newsroom is unavailable."},503);
 try{return reply(await repo.newsroom(actor));}catch(error){return failure(error);}
}
export async function POST(request:Request){
 if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return reply({error:"Not available."},404);
 if(!studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development"))return reply({error:"Request origin not allowed."},403);
 if(!request.headers.get("content-type")?.includes("application/json"))return reply({error:"Send JSON news data."},415);
 const actor=await studioActor(request),repo=studioRepository();if(!actor)return reply({error:"Sign in to continue."},401);if(!repo)return reply({error:"Newsroom is unavailable."},503);
 try{
  const reader=request.body?.getReader();if(!reader)return reply({error:"News data is missing."},400);
  const chunks:Uint8Array[]=[];let bytes=0;
  while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>8*1024*1024){await reader.cancel();return reply({error:"Newsroom data is too large."},413);}chunks.push(value);}
  let body;try{body=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{return reply({error:"Invalid news data."},400);}
  if(!Number.isInteger(body.revision)||body.revision<1)return reply({error:"Invalid news revision."},400);
  let errors;try{errors=newsroomErrors(body.document);}catch{return reply({error:"Invalid news data."},400);}
  if(errors.length)return reply({error:errors[0],errors},400);
  return reply(await repo.writeNewsroom(actor,body.revision,body.document));
 }catch(error){return failure(error);}
}
