import {studioActor,studioRepository} from "@/lib/esports/studio-server";
import {workspaceLinks} from "@/lib/esports/studio-permissions.mjs";

export const dynamic="force-dynamic";
export async function GET(request:Request){
  const headers={"Cache-Control":"private, no-store",Vary:"Cookie","X-Infirals-Workspace-Policy":"own-articles-v1"};
  const actor=await studioActor(request);
  if(!actor)return Response.json({links:[]},{status:401,headers});
  try{
    const access=await studioRepository()?.authorization(actor);
    return Response.json({links:workspaceLinks(access?.role)},{headers});
  }catch{return Response.json({links:[]},{headers});}
}
