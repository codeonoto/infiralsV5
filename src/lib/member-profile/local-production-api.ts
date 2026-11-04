import "server-only";
import {readRequestBytes,RequestBodyError} from "../security/request-body.mjs";

// Development-only bridge for production disk media and its authorization API.
// The remote API validates the user's bearer token and applies its normal policy.
export async function localProductionProfile(request:Request,path:string,token:string|null){
  if(process.env.NODE_ENV!=="development"||process.env.INFIRALS_LOCAL_PROFILE_API!=="production")return null;
  const source=new URL(request.url),origin=request.headers.get("origin");
  const local=(url:URL)=>["localhost","127.0.0.1"].includes(url.hostname)&&url.port==="3001";
  // Existing server components make synthetic read requests without a network port.
  // This bridge is never exposed as a route; writes still require a local Origin.
  const serverRead=request.method==="GET"&&((source.hostname==="internal.invalid"&&path==="navigation")||source.hostname==="localhost"&&!source.port);
  if(!local(source)&&!serverRead)return Response.json({error:{code:"FORBIDDEN",message:"Local access required."}},{status:403});
  let allowedOrigin=false;try{allowedOrigin=!!origin&&local(new URL(origin));}catch{}
  if(!["GET","HEAD"].includes(request.method)&&!allowedOrigin)return Response.json({error:{code:"FORBIDDEN",message:"Request origin not allowed."}},{status:403});
  const target=new URL("/api/member-profile/"+path,"https://infirals.in");target.search=source.search;
  const headers=new Headers();
  for(const key of ["content-type","if-none-match","idempotency-key","user-agent"])if(request.headers.has(key))headers.set(key,request.headers.get(key)!);
  const bearer=request.headers.get("authorization")||(token?`Bearer ${token}`:null);if(bearer)headers.set("authorization",bearer);
  if(origin)headers.set("origin",target.origin);
  let body:Uint8Array<ArrayBuffer>|undefined;
  try { body=["GET","HEAD"].includes(request.method)?undefined:await readRequestBytes(request,16*1024*1024); }
  catch(error) { if(error instanceof RequestBodyError)return Response.json({error:{code:"FILE_TOO_LARGE"}},{status:error.status});throw error; }
  const response=await fetch(target,{method:request.method,headers,body,cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(30000)});
  const outgoing=new Headers();
  for(const key of ["content-type","etag","content-disposition","retry-after","x-content-type-options","x-profile-self"])if(response.headers.has(key))outgoing.set(key,response.headers.get(key)!);
  const location=response.headers.get("location");if(location){const redirect=new URL(location,target);if(redirect.origin===target.origin){redirect.host=source.host;redirect.protocol=source.protocol;}outgoing.set("location",redirect.href);}
  outgoing.set("cache-control","private, no-store");
  return new Response(response.body,{status:response.status,headers:outgoing});
}
