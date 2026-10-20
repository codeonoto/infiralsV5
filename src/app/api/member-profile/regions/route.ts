import { profileRequest } from "@/lib/member-profile/server";
export async function POST(request: Request) { return profileRequest(request, "regions"); }
