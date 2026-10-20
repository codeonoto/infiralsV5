import {timingSafeEqual} from "node:crypto";
import {accountDeletions} from "@/lib/member-profile/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){return run(request);}
export async function POST(request:Request){return run(request);}
async function run(request:Request) {
 const secret=process.env.ACCOUNT_DELETION_WORKER_SECRET;
 const supplied=request.headers.get("authorization")?.replace(/^Bearer /,"")??"";
 const headers={"Cache-Control":"private, no-store"};
 if(!secret||secret.length<32)return Response.json({error:"Worker is not configured."},{status:503,headers});
 if(Buffer.byteLength(supplied)!==Buffer.byteLength(secret)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(secret)))return Response.json({error:"Forbidden."},{status:403,headers});
 try{const service=accountDeletions();try{await service.repository.pruneNotifications();}catch{/* Retention cleanup must not block deletion. */}return Response.json(await service.run(),{headers});}
 catch{return Response.json({error:"Worker could not finish. Durable jobs remain queued."},{status:503,headers});}
}
