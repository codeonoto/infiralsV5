import { profileRequest } from "@/lib/member-profile/server";
export const runtime = "nodejs";
export function POST(request: Request) { return profileRequest(request, "steam-import/refresh"); }
