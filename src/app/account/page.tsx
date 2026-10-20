import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { accountsEnabled } from "@/lib/accounts";

export const metadata: Metadata = { title: "Your profile", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  if (!accountsEnabled()) redirect("/auth");
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth");
  const { data: profile, error: profileError } = await supabase.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (profileError) throw new Error("Account details are temporarily unavailable.");
  if (!profile) redirect("/account/onboarding");
  redirect("/account/profile/edit");
}
