import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { AuthShell } from "@/components/accounts/auth-shell";
import { accountsEnabled } from "@/lib/accounts";
import { AccountArt } from "@/components/accounts/account-art";
import pageDesign from "@/components/ui/page-design.module.css";
import "./accounts.css";
import { authMode } from "@/lib/accounts/auth-view";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { guardianAdmin, guardianCookie, guardianRegistrationConfigured, guardianStatus, oauthGuardReady } from "@/lib/accounts/guardian-registration";
import { kaiPreviewAvailable, kaiPreviewKey, kaiPreviewOrigin } from "@/lib/accounts/kai-preview";
import { adultKaiConfig, localTurnstileSiteKey } from "@/lib/accounts/kai-adult";
import { kaiGuardianConfig } from "@/lib/accounts/kai-guardian";

export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };
export default async function AuthPage({ searchParams }: { searchParams: Promise<{ error?: string; view?: string; returnTo?: string; guardian?: string }> }) {
  const { error, view, returnTo, guardian } = await searchParams;
  const host = (await headers()).get("host");
  const kaiConfig = adultKaiConfig(host);
  const localReview = kaiConfig?.reviewOnly === true;
  const guardianSignup = guardianRegistrationConfigured() || Boolean(kaiConfig);
  const adultKai = kaiConfig ? {
    publishableKey: kaiConfig.key, configured: Boolean(kaiConfig.key && kaiConfig.secret), reviewOnly: localReview,
    ...(localReview && { turnstileSiteKey: localTurnstileSiteKey }),
  } : undefined;
  const liveKaiGuardian = Boolean(kaiGuardianConfig(host));
  const teenSignup = liveKaiGuardian || (Boolean(kaiPreviewKey()) && kaiPreviewAvailable(host));
  const approvalCookie = liveKaiGuardian && view === "signup" && guardian === "continue"
    ? (await cookies()).get(guardianCookie)?.value : undefined;
  const initialTeenApproval = approvalCookie
    ? (await guardianStatus(guardianAdmin(), approvalCookie, "guardian"))?.status === "approved" : false;
  const callbackError = error === "signup-oauth"
    ? "Signup didn’t finish. Try again and choose the Google or Discord account with the email you entered."
    : error === "signup-provider" ? "Provider signup didn’t finish. Choose a provider account with a verified email, or continue with email and password."
    : error === "callback" ? "Sign-in wasn’t completed. Please try again." : undefined;
  // Register now resumes setup for a verified identity without a member profile.
  // Recovery keeps its own form even when it carries an authenticated session.
  if (accountsEnabled() && view !== "reset") {
    if (teenSignup && host?.startsWith("127.0.0.1")) {
      const preview = new URL("/auth", kaiPreviewOrigin);
      for (const [name, value] of Object.entries({ view, error, returnTo })) {
        if (typeof value === "string") preview.searchParams.set(name, value);
      }
      redirect(preview.href);
    }
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (user && !(localReview && view === "signup")) {
      const { data: profile, error: profileError } = await client.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
      if (profileError) throw new Error("Account details are temporarily unavailable.");
      if (!profile) redirect("/account/onboarding");
    }
  }
  const oauthReady = accountsEnabled() && !localReview && await oauthGuardReady();
  return <main id="main" data-nav-tone="canvas" className={`${pageDesign.page} accounts-page`}>{accountsEnabled() ? <AuthShell callbackError={callbackError} accountRequired={error === "account-required"} oauthReady={oauthReady} initialMode={authMode(view)} guardedSignup={guardianSignup} teenSignup={teenSignup}
    adultKai={adultKai} liveKaiGuardian={liveKaiGuardian} initialTeenApproval={initialTeenApproval} /> : <section className="accounts-card">
    <AccountArt />
    <div className="accounts-form-wrap"><span className="mono-label">INFIRALS / YOUR ACCOUNT</span><h1>Coming soon.</h1><p>Account registration isn’t open yet. Find us on Discord while we get things ready.</p></div>
  </section>}</main>;
}
