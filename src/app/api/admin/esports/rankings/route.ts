import { studioActor,studioRepository } from "@/lib/esports/studio-server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { rankingErrors,rankingPublishErrors } from "@/lib/esports/rankings";
import { fetchRankingSource } from "@/lib/esports/ranking-import.mjs";
import { StudioError } from "@/lib/esports/studio-repository.mjs";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers});
function failure(error:unknown){const code=error instanceof StudioError?error.code:"";return reply({error:code==="FORBIDDEN"?"You do not have permission for this action.":code==="CONFLICT"?"Rankings changed in another session. Export your draft before reloading.":"Ranking request failed. Saved rankings are unchanged."},code==="FORBIDDEN"?403:code==="CONFLICT"?409:503);}
export async function GET(request:Request){
 if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return reply({error:"Not available."},404);
 const actor=await studioActor(request),repo=studioRepository();if(!actor)return reply({error:"Sign in to continue."},401);if(!repo)return reply({error:"Rankings unavailable."},503);
 try{return reply(await repo.rankings(actor));}catch(error){return failure(error);}
}
export async function POST(request:Request){
 if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return reply({error:"Not available."},404);
 if(!studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development"))return reply({error:"Request origin not allowed."},403);
 const actor=await studioActor(request),repo=studioRepository();if(!actor)return reply({error:"Sign in to continue."},401);if(!repo)return reply({error:"Rankings unavailable."},503);
 try{
  const access=await repo.rankings(actor);void access;
  if(!request.headers.get("content-type")?.includes("application/json"))return reply({error:"Send JSON ranking data."},415);
  const reader=request.body?.getReader();if(!reader)return reply({error:"Ranking data is missing."},400);const chunks:Uint8Array[]=[];let size=0;
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>3*1024*1024){await reader.cancel();return reply({error:"Ranking data is too large."},413);}chunks.push(value);}
  let body;try{body=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{return reply({error:"Invalid JSON."},400);}
  if(body.action==="fetch"){if(!["bgmi-teams","bgmi-players"].includes(body.source))return reply({error:"No website importer is configured for this board."},400);return reply({board:await fetchRankingSource(body.source)});}
  if(!Number.isInteger(body.revision)||body.revision<1)return reply({error:"Invalid ranking revision."},400);
  let errors;try{errors=rankingErrors(body.document);for(const record of body.document.boards??[])if(record.published)errors.push(...rankingPublishErrors(record.published));}catch{return reply({error:"Invalid ranking data."},400);}
  if(errors.length)return reply({error:errors[0]},400);
  return reply(await repo.writeRankings(actor,body.revision,body.document));
 }catch(error){return failure(error);}
}
