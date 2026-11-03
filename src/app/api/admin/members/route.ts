import {adminMembers} from "@/lib/admin/access";
import {studioActor,studioRepository} from "@/lib/esports/studio-server";
import {canOpenDashboard} from "@/lib/esports/studio-permissions.mjs";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
export async function GET(request:Request){
  const actor=await studioActor(request),repo=studioRepository();
  if(!actor)return Response.json({error:"Sign in to view access."},{status:401,headers});
  try{
    const access=await repo?.authorization(actor);
    if(!access||!canOpenDashboard(access.role))return Response.json({error:"Admin access required."},{status:403,headers});
    const candidate=new URL(request.url).searchParams.get("candidate")??undefined;
    if(candidate!==undefined){
      if(access.role!=="owner")return Response.json({error:"Only owners can find accounts to add."},{status:403,headers});
      if(!candidate.trim()||candidate.length>254)return Response.json({error:"Enter an email or username."},{status:400,headers});
    }
    return Response.json({members:await adminMembers(actor,candidate,new URL(request.url).searchParams.get("includeAssigned")==="true"),canEdit:access.role==="owner",actor},{headers});
  }catch{return Response.json({error:"The access directory could not be loaded. Try again."},{status:503,headers});}
}
