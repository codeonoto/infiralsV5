import {createClient} from "@supabase/supabase-js";
import {WebStandardStreamableHTTPServerTransport} from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {articleMcpServer,maxArticleMcpImageBytes} from "@/lib/admin/article-mcp";
import {listMediaLibrary} from "@/lib/admin/article-media-library";
import {storeArticleImage} from "@/lib/admin/article-media";
import {articleEditorCatalog} from "@/lib/admin/article-room";
import {readArticleWorkspaceFor} from "@/lib/admin/article-access";
import {validWorkspaceCommand} from "@/lib/admin/article-workspace";
import {articleRepository} from "@/lib/admin/article-repository.mjs";
import {studioRepository} from "@/lib/esports/studio-server";

export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
const limit=4*Math.ceil(maxArticleMcpImageBytes/3)+512*1024;
const deny=(message:string,status:number,extra?:HeadersInit)=>Response.json({error:message},{status,headers:{...headers,...extra}});
const enabled=()=>process.env.NODE_ENV==="development"||process.env.ARTICLE_MCP_ENABLED==="true";

export function GET(){
  return enabled()?deny("Use MCP Streamable HTTP POST.",405,{Allow:"POST"}):deny("Not available.",404);
}

export async function POST(request:Request){
  if(!enabled())return deny("Not available.",404);
  const origin=request.headers.get("origin");
  if(origin&&origin!==new URL(request.url).origin&&origin!==process.env.ESPORTS_STUDIO_ORIGIN)
    return deny("Origin is not allowed.",403);
  const token=request.headers.get("authorization")?.match(/^Bearer ([^\s,]{1,8192})$/i)?.[1];
  if(!token)return deny("An Article Contributor access token is required.",401,{"WWW-Authenticate":"Bearer"});
  if(!process.env.ARTICLE_DATABASE_URL)return deny("Article storage is unavailable.",503);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const repo=studioRepository();
  if(!url||!key||!repo)return deny("Article authentication is unavailable.",503);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return deny("Send an MCP JSON request.",415);
  if(Number(request.headers.get("content-length"))>limit)return deny("The draft request is too large.",413);

  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},
    global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(10000)})}});
  try{
    const {data,error}=await client.auth.getUser(token);
    if(error||!data.user)return deny("The access token is invalid or expired.",401,{"WWW-Authenticate":"Bearer"});
    const actor=data.user.id;
    const access=await repo.authorization(actor).catch((error:unknown)=>{
      if(error instanceof Error&&error.message==="FORBIDDEN")return null;
      throw error;
    });
    if(access?.role!=="article_editor")return deny("This connection requires an Article Contributor account.",403);

    const reader=request.body?.getReader();
    if(!reader)return deny("MCP request body required.",400);
    const decoder=new TextDecoder();
    let size=0,body="";
    for(;;){
      const chunk=await reader.read();
      if(chunk.done)break;
      size+=chunk.value.byteLength;
      if(size>limit){await reader.cancel();return deny("The draft request is too large.",413);}
      body+=decoder.decode(chunk.value,{stream:true});
    }
    let parsedBody:unknown;
    try{parsedBody=JSON.parse(body+decoder.decode());}catch{return deny("Invalid MCP JSON.",400);}
    const server=articleMcpServer(actor,{
      read:()=>readArticleWorkspaceFor({actor,role:"article_editor",gameIds:[]}),
      media:()=>listMediaLibrary({actor,role:"article_editor",gameIds:[]}),
      upload:storeArticleImage,
      save:command=>{
        if(!validWorkspaceCommand(command))throw Error("INVALID_COMMAND");
        return articleRepository().write(actor,command,{draftConnection:true});
      },
    },articleEditorCatalog().topics);
    const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
    await server.connect(transport);
    try{
      const response=await transport.handleRequest(request,{parsedBody});
      for(const [name,value] of Object.entries(headers))response.headers.set(name,value);
      return response;
    }finally{await server.close();}
  }catch{return deny("Article Room is unavailable. Try again.",503);}
}
