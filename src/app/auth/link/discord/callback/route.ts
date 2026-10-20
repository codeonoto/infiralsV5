import {cookies} from "next/headers";
import {createClient} from "@/lib/supabase/server";
import {readDiscordLinkState} from "@/lib/accounts/discord-link-state.mjs";

export const dynamic="force-dynamic";
export async function GET(request:Request) {
 const store=await cookies();
 const state=readDiscordLinkState(store.get("infirals_discord_link")?.value,process.env.SUPABASE_SECRET_KEY);
 store.delete("infirals_discord_link");
 let success=false;
 const label=state?.provider==="google"?"Google":"Discord";
 try {
  const client=await createClient();
  const current=await client.auth.getUser();
  const url=new URL(request.url),code=url.searchParams.get("code");
  if (state && current.data.user?.id===state.owner && code && !url.searchParams.has("error")) {
   const result=await client.auth.exchangeCodeForSession(code,state.flowId ? {flowId:state.flowId} : undefined);
   success=!result.error && result.data.user?.id===state.owner && Boolean(result.data.user?.identities?.some(i=>i.provider===(state.provider ?? "discord")));
   if (result.data.user && result.data.user.id!==state.owner) await client.auth.signOut({scope:"local"});
  }
 } catch { /* No raw provider messages, account identifiers or codes in the response. */ }
 return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sign-in connection | INFIRALS</title><body style="background:#f4f0e4;color:#30372a;font:16px Arial,Helvetica,sans-serif;padding:40px;line-height:1.6"><h1>${success?`${label} linked for sign-in`:`${label} linking was not completed`}</h1><p>${success?`Return to your INFIRALS account tab. You can now use ${label} to sign in. Public profile display stays under your control.`:"Return to your account tab and refresh your sign-in methods to check the current status."}</p></body></html>`,{status:success?200:400,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","X-Content-Type-Options":"nosniff"}});
}


