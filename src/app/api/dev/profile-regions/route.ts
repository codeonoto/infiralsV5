import { body, keys, text } from "@/lib/member-profile/validation.mjs";
import { searchRegions } from "@/lib/member-profile/regions.mjs";
import { json, safeError } from "@/lib/member-profile/errors.mjs";
import { profileDesignAvailable } from "@/lib/dev/profile-design-access.mjs";

// Static public geography only. Development fixture never targets account services.
export async function POST(request: Request) {
  if (!profileDesignAvailable(request.headers.get("host"))) return json({error:{code:"UNAVAILABLE"}},404);
  try {
    const origin = new URL(request.headers.get("origin") || "https://invalid.example");
    if (origin.host !== request.headers.get("host") || origin.protocol !== new URL(request.url).protocol) return json({error:{code:"FORBIDDEN"}},403);
    const input = await body(request,1024); keys(input,["query"]);
    return json({regions:searchRegions(text(input.query,0,160))});
  } catch (error) { const failure = safeError(error); return json({error:{code:failure.code}},failure.status); }
}
