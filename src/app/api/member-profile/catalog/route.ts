import { profileRequest } from "@/lib/member-profile/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET(request: Request) { return profileRequest(request, "catalog"); }
