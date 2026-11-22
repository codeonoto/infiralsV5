import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { accountsEnabled } from "@/lib/accounts";
import { guardianAccountState, teenSignupConfigured } from "@/lib/accounts/guardian-registration";
import { AccountArt } from "@/components/accounts/account-art";
import { SignOut } from "@/components/accounts/sign-out";
import { GuardianSignupChoice } from "@/components/accounts/guardian-registration";
import { AccountAgeCheck } from "@/components/accounts/account-age-check";
import { profileReturnPath } from "@/lib/accounts/return-path";
import pageDesign from "@/components/ui/page-design.module.css";
import "../auth/accounts.css";

export const metadata: Metadata = { title: "Your profile", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  if (!accountsEnabled()) redirect("/auth");
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth");
  const guardian = await guardianAccountState(supabase);
  const { data: profile, error: profileError } = await supabase.from("account_profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (profileError) throw new Error("Account details are temporarily unavailable.");
  if (guardian === "held" || guardian === "age_review" || guardian === "age_missing" || guardian === "closed" || (guardian === "private" && profile)) return <main id="main" data-nav-tone="canvas" data-ambient-active="false" className={`${pageDesign.page} accounts-page`}>
    <section className="accounts-card accounts-auth-shell accounts-onboarding-shell" data-signup="true">
      <div className="accounts-art-frame"><AccountArt fixedQuote /></div>
      <div className="accounts-form-wrap"><div className="accounts-guardian">
      {guardian === "held" ? <GuardianSignupChoice legacy teenSignup={teenSignupConfigured()} /> : guardian === "age_missing" ? <AccountAgeCheck teenSignup={teenSignupConfigured()} /> : <>
        <header className="accounts-guardian-account">
          <h1>{guardian === "private" ? "Your private account" : "Account access paused"}</h1>
          {guardian === "private" ? <p>You’re signed in as <strong>{profile?.username}</strong>. Your profile is private.</p> : <p>{guardian === "age_review" ? "We need to confirm your age before you can use your account. Contact support for next steps." : "Contact support for help with access to your account."}</p>}
        </header>
      </>}
      <div className="accounts-guardian-support">
        <a href="mailto:help@infirals.in">Contact account support</a>
        <a href="mailto:official@infirals.in?subject=Privacy%20request">Request account data or deletion</a>
      </div>
      <SignOut />
      </div></div>
    </section>
  </main>;
  const { returnTo } = await searchParams;
  const destination = profileReturnPath(typeof returnTo === "string" ? returnTo : null);
  if (!profile) redirect(destination === "/account" ? "/account/onboarding" : `/account/onboarding?returnTo=${encodeURIComponent(destination)}`);
  if (destination !== "/account") redirect(destination);
  redirect("/account/profile/edit");
}
