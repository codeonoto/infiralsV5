import { profileRequest } from "@/lib/member-profile/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ operation: string[] }> };
async function handle(request: Request, context: Context) {
  const { operation } = await context.params;
  const url = new URL(request.url);
  // Next's proxy can normalize request.url to localhost; Host preserves the callback's loopback address.
  const loopbackCallback = request.headers.get("host") === "127.0.0.1:3001";
  if(request.method === "GET" && operation.join("/") === "connections/spotify/callback" && loopbackCallback && process.env.MEMBER_PROFILE_ORIGIN === "http://localhost:3001") {
    const target=new URL("/api/member-profile/connections/spotify/callback",process.env.MEMBER_PROFILE_ORIGIN);
    for(const key of ["code","state","error"]) { const value=url.searchParams.get(key); if(value)target.searchParams.set(key,value); }
    return new Response(null,{status:303,headers:{Location:target.href,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
  }
  return profileRequest(request, operation.join("/"));
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
