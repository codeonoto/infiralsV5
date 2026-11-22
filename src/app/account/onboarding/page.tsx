import { redirect } from "next/navigation";
import { accountsEnabled } from "@/lib/accounts";
import { createClient } from "@/lib/supabase/server";
import { OnboardingView } from "@/components/accounts/onboarding-view";
import { guardianAccountState, guardianRegistrationConfigured } from "@/lib/accounts/guardian-registration";
import { validBirthdate } from "@/lib/accounts/profile";
import { profileReturnPath } from "@/lib/accounts/return-path";
import "../../auth/accounts.css";

export const metadata = { title: "Finish your account setup", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  if (!accountsEnabled()) redirect("/auth");
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth");
  const { data: profile } = await supabase.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (profile) redirect("/account");
  const requestedName = typeof user.user_metadata.infirals_username === "string" ? user.user_metadata.infirals_username : "";
  const savedBirthdate = guardianRegistrationConfigured() ? await supabase.rpc("account_signup_birthdate") : null;
  if (savedBirthdate?.error) throw new Error("Signup details are temporarily unavailable.");
  const claimedDob = savedBirthdate?.data ?? user.user_metadata.infirals_signup_birthdate;
  const birthdate = typeof claimedDob === "string" && validBirthdate(claimedDob) ? claimedDob : "";
  const guardian = await guardianAccountState(supabase);
  if (guardian === "held" || guardian === "age_review" || guardian === "age_missing" || guardian === "closed") redirect("/account");
  const { returnTo } = await searchParams;
  const destination = profileReturnPath(typeof returnTo === "string" ? returnTo : null);
  return <OnboardingView username={requestedName} birthdate={birthdate} birthdateLocked={Boolean(birthdate && savedBirthdate?.data)}
    marketing={user.user_metadata.marketing_opt_in === true}
    privateAccount={guardian === "private"} destination={destination === "/account" ? undefined : destination} />;
}
