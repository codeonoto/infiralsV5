import {adminAccessHistory,adminMembers} from "@/lib/admin/access";
import {studioActor,studioRepository} from "@/lib/esports/studio-server";
import {canOpenDashboard} from "@/lib/esports/studio-permissions.mjs";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
export async function GET(request:Request){
  const actor=await studioActor(request),repo=studioRepository();
  if(!actor)return Response.json({error:"Sign in to view access."},{status:401,headers});
  try{
    const access=await repo?.authorization(actor);
    if(!access||!canOpenDashboard(access.role))return Response.json({error:"Admin access required."},{status:403,headers});
    const params=new URL(request.url).searchParams;
    if(params.get("view")==="history"){
      const before=params.get("before");
      if(before!==null&&(!/^[1-9][0-9]{0,18}$/.test(before)||(before.length===19&&before>"9223372036854775807")))
        return Response.json({error:"This history page is invalid. Reload the history."},{status:400,headers});
      try{return Response.json(await adminAccessHistory(actor,before),{headers});}
      catch(error){
        if(error instanceof Error&&"code" in error&&error.code==="42P01"&&error.message.includes("member_access_history"))
          return Response.json({error:"Access history will be available after the database migration.",code:"HISTORY_SETUP_PENDING"},{status:503,headers});
        return Response.json({error:"Access history could not be loaded."},{status:503,headers});
      }
    }
    const candidate=params.get("candidate")??undefined;
    if(candidate!==undefined){
      if(access.role!=="owner")return Response.json({error:"Only owners can find accounts to add."},{status:403,headers});
      if(!candidate.trim()||candidate.length>254)return Response.json({error:"Enter an email or username."},{status:400,headers});
    }
    return Response.json({members:await adminMembers(actor,candidate,params.get("includeAssigned")==="true"),canEdit:access.role==="owner",actor},{headers});
  }catch{return Response.json({error:"The access directory could not be loaded. Try again."},{status:503,headers});}
}
