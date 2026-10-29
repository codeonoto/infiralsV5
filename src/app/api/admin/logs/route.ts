import {studioActor,studioRepository} from "@/lib/esports/studio-server";
import {managesAllGames} from "@/lib/esports/studio-permissions.mjs";
import {adminOperations} from "@/lib/admin/operations";
import {logStreamSlot,openLogStream} from "@/lib/admin/live-logs";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, no-transform","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){
  const actor=await studioActor(request);if(!actor)return Response.json({error:"Sign in to view logs."},{status:401,headers});
  try{
    const access=await studioRepository()?.authorization(actor);
    if(!access||!managesAllGames(access.role))return Response.json({error:"Server access required."},{status:403,headers});
    const service=new URL(request.url).searchParams.get("service")??"";
    if(!/^[a-zA-Z0-9@._-]{1,80}$/.test(service)||(await adminOperations())?.services.some(row=>row.id===service)!==true)return Response.json({error:"Choose a monitored service."},{status:400,headers});
    const release=logStreamSlot(actor);if(!release)return Response.json({error:"Too many log streams are open."},{status:429,headers});
    try{return new Response(await openLogStream(service,request.signal,release),{headers:{...headers,"Content-Type":"text/event-stream","X-Accel-Buffering":"no"}});}catch{release();throw Error();}
  }catch{return Response.json({error:"Live log connection unavailable."},{status:503,headers});}
}
