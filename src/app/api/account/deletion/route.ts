import {readRequestText,RequestBodyError} from "@/lib/security/request-body.mjs";
import {cookies} from "next/headers";
import {createHash} from "node:crypto";
import {createClient as createAuthClient} from "@supabase/supabase-js";
import {createClient} from "@/lib/supabase/server";
import {accountDeletions} from "@/lib/member-profile/server";
import {createDeletionProof,validDeletionProof} from "@/lib/accounts/account-deletion-proof.mjs";
import {deletionEmailRedirect} from "@/lib/accounts/deletion-email.mjs";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const cookieName="infirals_account_deletion";
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
export async function GET(request:Request){return handle(request);}
export async function POST(request:Request){return handle(request);}
async function handle(request:Request) {
 try {
  const origin=process.env.MEMBER_PROFILE_ORIGIN,secret=process.env.SUPABASE_SECRET_KEY;
  if(!origin||!secret||process.env.MEMBER_PROFILE_AUTH_URL!==process.env.NEXT_PUBLIC_SUPABASE_URL)return reply({error:"Account deletion is unavailable."},503);
  if(request.method==="POST"&&(request.headers.get("origin")!==origin||["cross-site","same-site"].includes(request.headers.get("sec-fetch-site")??"")))return reply({error:"This request is not allowed."},403);
  const client=await createClient(),current=await client.auth.getUser();
  const user=current.data.user;
  if(current.error||!user)return reply({error:"Sign in to manage your account deletion."},401);
  const ownerKey=createHash("sha256").update(user.id).digest("hex");
  if((request.method==="POST"||request.headers.has("X-Profile-Owner"))&&request.headers.get("X-Profile-Owner")!==ownerKey)return reply({error:"Refresh this account before continuing."},403);
  const session=await client.auth.getSession();
  let sessionId;
  try{sessionId=JSON.parse(Buffer.from(session.data.session!.access_token.split('.')[1],"base64url").toString()).session_id;}catch{return reply({error:"Sign in again before continuing."},401);}
  if(typeof sessionId!=="string"||!/^[0-9a-f-]{36}$/i.test(sessionId))return reply({error:"Sign in again before continuing."},401);
  const service=accountDeletions(),status=await service.status(user.id,sessionId);
  if(request.method==="GET")return reply({...status,ownerKey});
  if(Number(request.headers.get("content-length")??0)>8192)return reply({error:"Invalid request."},400);
  const raw=await readRequestText(request,8192);if(raw.length>8192)return reply({error:"Invalid request."},400);
  let body;try{body=JSON.parse(raw);}catch{return reply({error:"Invalid request."},400);}
  const fields:Record<string,string[]>={send:["action","captchaToken"],verify:["action","code"],schedule:["action","confirmation"],cancel:["action"],delete_now:["action","confirmation"]};
  if(!body||!fields[body.action]||Object.keys(body).length!==fields[body.action].length||Object.keys(body).some(key=>!fields[body.action].includes(key)))return reply({error:"Invalid request."},400);
  if(body.action==="cancel") {
   if(status.status==="processing"||status.pending&&new Date(status.dueAt).getTime()<=Date.now())return reply({error:"Permanent deletion has already started and cannot be cancelled."},409);
   return reply(await service.cancel(user.id));
  }
  if(status.status==="processing")return reply({error:"Permanent deletion is already in progress."},409);
  if(!user.email||!user.email_confirmed_at)return reply({error:"A verified account email is required before deletion."},409);
  const store=await cookies();
  const proof=store.get(cookieName)?.value;
  const ephemeral=()=>createAuthClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(15000)})}});
  const intent=status.pending?"delete_now":"schedule";
  const saveProof=(stage:string)=>store.set(cookieName,createDeletionProof(user.id,user.email!,stage,secret,Date.now(),intent),{httpOnly:true,sameSite:"lax",secure:new URL(origin).protocol==="https:",path:"/",maxAge:600});
  if(body.action==="send") {
   if(typeof body.captchaToken!=="string"||!body.captchaToken||body.captchaToken.length>4096)return reply({error:"Complete the security check first."},400);
   store.delete(cookieName);
   const sent=await ephemeral().auth.signInWithOtp({email:user.email,options:{shouldCreateUser:false,captchaToken:body.captchaToken,emailRedirectTo:deletionEmailRedirect(origin,intent)}});
   if(sent.error)return reply({error:"The verification email could not be sent. Wait a minute and try again."},429);
   saveProof("sent");return reply({sent:true});
  }
  if(body.action==="verify") {
   if(!validDeletionProof(proof,user.id,user.email,"sent",secret,Date.now(),intent)||typeof body.code!=="string"||!/^\d{6,10}$/.test(body.code))return reply({error:"Request a new verification code and try again."},400);
   const verifier=ephemeral(),verified=await verifier.auth.verifyOtp({email:user.email,token:body.code,type:"email"});
   const sameOwner=!verified.error&&verified.data.user?.id===user.id;
   if(verified.data.session)await verifier.auth.signOut({scope:"local"});
   if(!sameOwner)return reply({error:"That verification code is invalid or expired."},400);
   saveProof("verified");return reply({verified:true});
  }
  if(body.confirmation!=="DELETE"||!validDeletionProof(proof,user.id,user.email,"verified",secret,Date.now(),body.action))return reply({error:"Verify your email for this deletion action and type DELETE before continuing."},403);
  if(body.action==="schedule") {
   const next=await service.schedule(user.id);store.delete(cookieName);return reply(next);
  }
  await service.expedite(user.id);
  const result=await service.run(user.id);
  store.delete(cookieName);
  if(result.deleted) {
   await client.auth.signOut({scope:"local"}).catch(()=>{});
   for(const item of store.getAll())if(item.name.startsWith("sb-")&&item.name.includes("-auth-token"))store.delete(item.name);
   return reply({deleted:true});
  }
  return reply({pending:true,status:"processing"},202);
 } catch(error) {
  if(error instanceof RequestBodyError)return reply({error:"Invalid request."},error.status);
  if(error instanceof Error&&["SESSION_EXPIRED","FORBIDDEN","UNAVAILABLE"].includes(error.message))return reply({error:"Sign in again or refresh your account to continue."},403);
  return reply({error:"Account deletion could not finish. Refresh its status before retrying."},503);
 }
}
