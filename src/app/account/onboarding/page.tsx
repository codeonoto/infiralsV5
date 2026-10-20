import { redirect } from "next/navigation";
import { accountsEnabled } from "@/lib/accounts";
import { createClient } from "@/lib/supabase/server";
import { OnboardingView } from "@/components/accounts/onboarding-view";
import "../../auth/accounts.css";

export const metadata = { title: "Choose your username", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function OnboardingPage() {
  if (!accountsEnabled()) redirect("/auth");
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth");
  const { data: profile } = await supabase.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (profile) redirect("/account");
  const requestedName = typeof user.user_metadata.infirals_username === "string" ? user.user_metadata.infirals_username : "";
  return <OnboardingView username={requestedName} marketing={user.user_metadata.marketing_opt_in === true} />;
}
