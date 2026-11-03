import "server-only";
import {createClient} from "@supabase/supabase-js";
import {studioRepository,studioResolveAccount} from "@/lib/esports/studio-server";
import {defaultProfileAvatar} from "@/lib/profile-avatar.mjs";

export type AdminMember={id:string;name:string;username:string;email:string|null;avatar:string;role:string;gameIds:string[];eventIds:string[];joinedAt:string};

export async function adminMembers(actor:string,candidate?:string,includeAssigned=false):Promise<AdminMember[]>{
  const repo=studioRepository();if(!repo)throw Error("Access registry unavailable");
  // Repository checks access before any service-key identity lookup.
  const staff=await repo.adminMembers(actor);
  let candidateId:string|null=null;
  if(candidate!==undefined){
    if((await repo.authorization(actor)).role!=="owner")throw Error("Owner access required");
    candidateId=await studioResolveAccount(candidate);
    if(!candidateId||!includeAssigned&&staff.some((row:{id:string})=>row.id===candidateId))return [];
  }else if(!staff.length)return [];
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.SUPABASE_SECRET_KEY)throw Error("Identity directory unavailable");
  const admin=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(10000)})}});
  const ids=candidateId?[candidateId]:staff.map((row:{id:string})=>row.id);
  const {data:profiles,error}=await admin.from("account_profiles").select("user_id,username,created_at").in("user_id",ids).order("created_at").limit(1000);
  if(error)throw Error("Member directory unavailable");
  // Bounded per-user reads avoid sending Auth metadata or identities to the client.
  const result:AdminMember[]=[];
  for(let start=0;start<(profiles?.length??0);start+=8){
    result.push(...await Promise.all(profiles!.slice(start,start+8).map(async profile=>{
      const [{data:auth,error:authError},{data:overview}]=await Promise.all([admin.auth.admin.getUserById(profile.user_id),admin.rpc("get_member_overview",{username:profile.username})]);
      if(authError)throw Error("Account details unavailable");
      const access=staff.find((row:{id:string})=>row.id===profile.user_id);
      const avatar=typeof overview?.avatarURL==="string"?overview.avatarURL:defaultProfileAvatar(profile.user_id);
      return {id:profile.user_id,username:profile.username,name:overview?.displayName||profile.username,email:auth.user?.email??null,avatar,role:access?.role??"member",gameIds:access?.gameIds??[],eventIds:access?.eventIds??[],joinedAt:profile.created_at};
    })));
  }
  return result;
}
