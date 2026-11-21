import {articleMcpEnabled,newOwnerMcpToken,ownerMcpTokenHash} from "@/lib/admin/article-mcp-credentials";
import {articleRepository} from "@/lib/admin/article-repository.mjs";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {studioOriginAllowed} from "@/lib/esports/studio-origin";

export const runtime="nodejs";
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{
  "Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow",
}});

async function handle(request:Request){
  if(!articleMcpEnabled()||!process.env.ARTICLE_DATABASE_URL)return reply({error:"MCP is unavailable."},404);
  const identity=await requireAdminIdentity();
  if(identity.role!=="owner")return reply({error:"Only an owner can manage this connection."},403);
  if(request.method!=="GET"&&!studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development"))
    return reply({error:"Manage this connection from Creator Room."},403);
  try{
    const repo=articleRepository();
    if(request.method==="GET")return reply({expiresAt:await repo.ownerMcpTokenStatus(identity.actor)});
    if(request.method==="DELETE"){
      await repo.setOwnerMcpToken(identity.actor);
      return reply({expiresAt:null});
    }
    const token=newOwnerMcpToken();
    const expiresAt=await repo.setOwnerMcpToken(identity.actor,ownerMcpTokenHash(token));
    return reply({expiresAt,token});
  }catch(error){
    if(error instanceof Error&&error.message==="FORBIDDEN")return reply({error:"Only an owner can manage this connection."},403);
    return reply({error:"Could not manage the MCP connection. Try again."},503);
  }
}

export const GET=handle;
export const POST=handle;
export const DELETE=handle;
