import type { Metadata } from "next";
import { AuthShell } from "@/components/accounts/auth-shell";
import { accountsEnabled } from "@/lib/accounts";
import { AccountArt } from "@/components/accounts/account-art";
import pageDesign from "@/components/ui/page-design.module.css";
import "./accounts.css";
import { authMode } from "@/lib/accounts/auth-view";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };
export default async function AuthPage({ searchParams }: { searchParams: Promise<{ error?: string; view?: string }> }) {
  const { error, view } = await searchParams;
  // Register now resumes setup for a verified identity without a member profile.
  // Recovery keeps its own form even when it carries an authenticated session.
  if (accountsEnabled() && view !== "reset") {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (user) {
      const { data: profile, error: profileError } = await client.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
      if (profileError) throw new Error("Account details are temporarily unavailable.");
      if (!profile) redirect("/account/onboarding");
    }
  }
  return <main id="main" data-nav-tone="canvas" className={`${pageDesign.page} accounts-page`}>{accountsEnabled() ? <AuthShell callbackError={error === "callback"} initialMode={authMode(view)} /> : <section className="accounts-card">
    <AccountArt />
    <div className="accounts-form-wrap"><span className="mono-label">INFIRALS / YOUR ACCOUNT</span><h1>Coming soon.</h1><p>Account registration isn’t open yet. Find us on Discord while we get things ready.</p></div>
  </section>}</main>;
}
