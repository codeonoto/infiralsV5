import { NextResponse } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { createClient } from "@/lib/supabase/server";
import { profileRequest } from "@/lib/member-profile/server";
import { defaultProfileAvatar } from "@/lib/profile-avatar.mjs";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
  if (!accountsEnabled()) return reply({ signedIn: false }, 404);
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return reply({ signedIn: false }, 401);
  const { data: profile, error: profileError } = await client.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (profileError) return reply({ error: "Account temporarily unavailable." }, 503);
  // An identity-verification session is not a completed INFIRALS registration.
  if (!profile) return reply({ signedIn: false });
  let displayName = profile?.username || "Member";
  let avatar = defaultProfileAvatar(user.id);
  let level = 0, xpFill = 0;
  if (profile && process.env.MEMBER_PROFILE_ENABLED === "true") {
    const result = await profileRequest(request, "");
    if (result.status === 401) return reply({ signedIn: false }, 401);
    if (!result.ok) return reply({error:"Profile temporarily unavailable."},503);
    if (result.ok) {
      const owner = await result.json();
      level = owner.progress?.level ?? 0; xpFill = owner.progress?.fill ?? 0;
      displayName = owner.profile.displayName || owner.username;
      avatar = owner.defaultAvatarURL || avatar;
      if (owner.profile.avatarAssetId) avatar = `/api/profile-media/${owner.profile.avatarAssetId}`;
    }
  }
  // Navbar receives only its own display fields, never the private owner DTO.
  return reply({ signedIn: true, displayName, avatar, level, xpFill });
}


