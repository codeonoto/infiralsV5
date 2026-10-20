import { NextResponse } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { createClient } from "@/lib/supabase/server";
import { profileRequest } from "@/lib/member-profile/server";
import { defaultProfileAvatar } from "@/lib/profile-avatar.mjs";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
  if (!accountsEnabled()) return reply({ signedIn: false }, 404);
  if (process.env.MEMBER_PROFILE_ENABLED === "true") {
    // One verified session and a narrow projection; never load library/provider stats.
    const result = await profileRequest(request, "navigation");
    if (result.status === 401) return reply({ signedIn: false }, 401);
    return reply(await result.json(), result.status);
  }
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return reply({ signedIn: false }, 401);
  const { data: profile, error: profileError } = await client.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (profileError) return reply({ error: "Account temporarily unavailable." }, 503);
  // An identity-verification session is not a completed INFIRALS registration.
  if (!profile) return reply({ signedIn: false });
  // Navbar receives only its own display fields, never the private owner DTO.
  return reply({ signedIn: true, displayName: profile.username || "Member", avatar: defaultProfileAvatar(user.id), level: 0, xpFill: 0 });
}


