import {readRequestText,RequestBodyError} from "@/lib/security/request-body.mjs";
import {createHash} from "node:crypto";
import {cookies} from "next/headers";
import {createClient} from "@/lib/supabase/server";
import {accountDeletions} from "@/lib/member-profile/server";
import {sessionDevice} from "@/lib/accounts/session-device.mjs";

export const runtime="nodejs";
export const dynamic="force-dynamic";
type SessionRow={agent:string;id:string;current:boolean;createdAt:string|null;lastSeenAt:string|null};
type Revocation={removed:number;currentRemoved:boolean};
type ValueConnection<T>={query:(sql:string,args:unknown[])=>Promise<{rows:{value:T}[]}>};
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
export async function GET(request:Request){return handle(request);}
export async function POST(request:Request){return handle(request);}
async function handle(request:Request) {
 try {
  const origin=process.env.MEMBER_PROFILE_ORIGIN;
  if(!origin||process.env.MEMBER_PROFILE_AUTH_URL!==process.env.NEXT_PUBLIC_SUPABASE_URL)return reply({error:"Sessions are unavailable."},503);
  if(request.method==="POST"&&(request.headers.get("origin")!==origin||["cross-site","same-site"].includes(request.headers.get("sec-fetch-site")??"")))return reply({error:"This request is not allowed."},403);
  const client=await createClient(),current=await client.auth.getUser(),user=current.data.user;
  if(current.error||!user)return reply({error:"Sign in again to manage sessions."},401);
  const ownerKey=createHash("sha256").update(user.id).digest("hex");
  if(request.headers.get("X-Profile-Owner")!==ownerKey)return reply({error:"Refresh this account before continuing."},403);
  const {data:{session}}=await client.auth.getSession();
  let currentId;try{currentId=JSON.parse(Buffer.from(session!.access_token.split('.')[1],"base64url").toString()).session_id;}catch{return reply({error:"Sign in again to manage sessions."},401);}
  if(typeof currentId!=="string"||!/^[0-9a-f-]{36}$/i.test(currentId))return reply({error:"Sign in again to manage sessions."},401);
  const repository=accountDeletions().repository;
  if(request.method==="GET") {
   const rows=await repository.transaction(user.id,"service_role",async (db:ValueConnection<SessionRow[]>)=>(await db.query("select member_profile.member_sessions($1,$2) value",[currentId,(request.headers.get("user-agent")??"").slice(0,512)])).rows[0].value,"read committed");
   return reply({sessions:rows.map((row:SessionRow)=>({id:row.id,current:row.current,createdAt:row.createdAt,lastSeenAt:row.lastSeenAt,...sessionDevice(row.agent)}))});
  }
  if(Number(request.headers.get("content-length")??0)>1024)return reply({error:"Invalid request."},400);
  const raw=await readRequestText(request,1024);if(raw.length>1024)return reply({error:"Invalid request."},400);
  let body;try{body=JSON.parse(raw);}catch{return reply({error:"Invalid request."},400);}
  if(!body||!["one","others"].includes(body.action)||Object.keys(body).some(key=>!["action","sessionId"].includes(key))||body.action==="one"&&(typeof body.sessionId!=="string"||!/^[0-9a-f-]{36}$/i.test(body.sessionId))||body.action==="others"&&Object.keys(body).length!==1)return reply({error:"Invalid request."},400);
  const result=await repository.transaction(user.id,"service_role",async (db:ValueConnection<Revocation>)=>(await db.query("select member_profile.revoke_member_session($1,$2,$3) value",[currentId,body.action==="one"?body.sessionId:null,body.action==="others"])).rows[0].value,"read committed");
  if(result.currentRemoved) {
   await client.auth.signOut({scope:"local"}).catch(()=>{});
   const store=await cookies();for(const item of store.getAll())if(item.name.startsWith("sb-")&&item.name.includes("-auth-token"))store.delete(item.name);
  }
  return reply(result);
 }catch(error){if(error instanceof RequestBodyError)return reply({error:"Invalid request."},error.status);return reply({error:error instanceof Error&&error.message==="SESSION_EXPIRED"?"This session has ended. Sign in again.":"Sessions could not be updated. Refresh and retry."},error instanceof Error&&["SESSION_EXPIRED","FORBIDDEN"].includes(error.message)?403:503);}
}
