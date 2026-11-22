import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { accountsEnabled } from "@/lib/accounts";
import { createClient } from "@/lib/supabase/server";
import { cardFont } from "./profile-font";
import { profileRequest, accountDeletions } from "@/lib/member-profile/server";
import { errorMessage } from "@/lib/member-profile/client";
import { PersistentOwnerDashboard } from "@/components/account/profile-design/persistent-owner-dashboard";
import { guardianAccountState } from "@/lib/accounts/guardian-registration";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit your profile", robots: { index: false, follow: false } };
export default async function ProfileEditPage() {
  if (!accountsEnabled()) redirect("/auth");
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect("/auth");
  if (await guardianAccountState(client) !== "ordinary") redirect("/account");
  const { data: account, error: accountError } = await client.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (accountError) throw new Error("Account details are temporarily unavailable.");
  if (!account) redirect("/account/onboarding");
  if (process.env.MEMBER_PROFILE_ENABLED === "true" && (await accountDeletions().call(user.id,"account_deletion_status")).pending) redirect("/account/deletion");
  // The same P3 boundary verifies the current Auth session, revocation and onboarding.
  // No private owner fields are serialized into the page payload on an error.
  const request = new Request("http://localhost/api/member-profile", { headers: await headers() });
  const result = await profileRequest(request, "");
  const payload = await result.json();
  const body = result.ok ? null : payload;
  if (body?.error?.code === "SESSION_EXPIRED") redirect("/auth");
  return <PersistentOwnerDashboard cardFontClassName={cardFont.variable} initialOwner={result.ok ? payload : undefined} initialError={body ? errorMessage(body.error?.reason ?? body.error?.code) : ""} />;
}
