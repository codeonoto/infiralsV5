import {readRequestText,RequestBodyError} from "@/lib/security/request-body.mjs";
import {cookies} from "next/headers";
import {createClient} from "@/lib/supabase/server";
import {profileRequest} from "@/lib/member-profile/server";
import {createDiscordLinkState,canUnlinkDiscord} from "@/lib/accounts/discord-link-state.mjs";
import {signInEmails} from "@/lib/accounts/sign-in-emails";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(value:object,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
export async function GET(request:Request) {return handle(request);}
export async function POST(request:Request) {return handle(request);}
async function handle(request:Request) {
 try {
  const origin=process.env.MEMBER_PROFILE_ORIGIN;
  if (!origin || !process.env.SUPABASE_SECRET_KEY || process.env.MEMBER_PROFILE_AUTH_URL!==process.env.NEXT_PUBLIC_SUPABASE_URL) return reply({error:"Account linking is not configured."},503);
  if (request.method==="POST" && (request.headers.get("origin")!==origin || ["same-site","cross-site"].includes(request.headers.get("sec-fetch-site") ?? ""))) return reply({error:"This request is not allowed."},403);
  const gate=await profileRequest(new Request(request.url,{headers:request.headers}),"");
  if (!gate.ok) return gate;
  const owner=await gate.json();
  const client=await createClient();
  const {data:{user},error}=await client.auth.getUser();
  if (error || !user) return reply({error:"Sign in again before managing Discord."},401);
  if (request.method==="GET") return reply({providers:[...new Set((user.identities ?? []).map(i=>i.provider).filter(provider=>provider!=="email").concat(owner.emailPasswordEnabled ? ["email"] : []))],email:user.email_confirmed_at ? user.email : null,providerEmails:signInEmails(user,owner.emailPasswordEnabled === true),canUnlink:canUnlinkDiscord(user),discord:owner.discord ?? null});
  if (Number(request.headers.get("content-length") ?? 0)>1024) return reply({error:"Invalid request."},400);
  const raw=await readRequestText(request,1024);if (raw.length>1024) return reply({error:"Invalid request."},400);
  const body=JSON.parse(raw);
  if (!body || Object.keys(body).some(key=>!["action","provider"].includes(key)) || !["link","unlink"].includes(body.action) || !["discord","google"].includes(body.provider ?? "discord")) return reply({error:"Invalid request."},400);
  const provider: "discord"|"google"=body.provider ?? "discord";
  const label=provider==="google"?"Google":"Discord";
  if (body.action==="unlink") {
   if (provider!=="discord") return reply({error:"This sign-in method cannot be removed here."},400);
   if (!canUnlinkDiscord(user)) return reply({error:"Keep another verified sign-in method before unlinking Discord."},409);
   const identity=user.identities!.find(i=>i.provider==="discord")!;
   const hidden=await profileRequest(new Request(new URL("/api/member-profile/discord-visibility",origin),{method:"POST",headers:{cookie:request.headers.get("cookie") ?? "",origin,"Content-Type":"application/json","X-Profile-Owner":owner.ownerKey},body:JSON.stringify({visible:false})}),"discord-visibility");
   if (!hidden.ok) return reply({error:"Discord public display could not be cleared. Nothing was unlinked; refresh and retry."},503);
   const result=await client.auth.unlinkIdentity(identity);
   if (result.error) return reply({error:"Discord could not be unlinked. Your existing sign-in methods are preserved."},409);
   return reply({unlinked:true});
  }
  if (user.identities?.some(i=>i.provider===provider)) return reply({error:`${label} is already linked. Refresh your sign-in methods.`},409);
  const store=await cookies();
  if (store.get("infirals_discord_link")) return reply({error:"A sign-in linking request is already open. Complete it or wait ten minutes before retrying."},409);
  const result=await client.auth.linkIdentity({provider,options:{redirectTo:origin+"/auth/link/discord/callback",skipBrowserRedirect:true}});
  if (result.error || !result.data.url) return reply({error:result.error?.code==="manual_linking_disabled" ? "Sign-in linking is not enabled in Supabase yet. Your account is unchanged." : `${label} linking could not start. Check the provider and identity-linking configuration.`},503);
  const destination=new URL(result.data.url);
  if (![new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin,provider==="discord"?"https://discord.com":"https://accounts.google.com"].includes(destination.origin)) return reply({error:"Account linking could not start safely."},503);
  store.set("infirals_discord_link",createDiscordLinkState(user.id,process.env.SUPABASE_SECRET_KEY,Date.now(),result.data.flowId ?? null,provider),{httpOnly:true,sameSite:"lax",secure:new URL(origin).protocol==="https:",path:"/",maxAge:600});
  return reply({url:result.data.url});
 } catch (error) {if(error instanceof RequestBodyError)return reply({error:"Invalid request."},error.status);return reply({error:"Account linking is temporarily unavailable."},503);}
}


