import {NextResponse} from "next/server";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {managesAllGames} from "@/lib/esports/studio-permissions.mjs";
import {adminOperations} from "@/lib/admin/operations";

export const dynamic="force-dynamic";
export async function GET(){
  const identity=await requireAdminIdentity();
  const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
  if(!managesAllGames(identity.role))return NextResponse.json({error:"This account cannot view server operations."},{status:403,headers});
  const snapshot=await adminOperations();
  return NextResponse.json({snapshot},{headers,status:snapshot?200:503});
}
