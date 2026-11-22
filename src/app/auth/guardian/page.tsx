import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountArt } from "@/components/accounts/account-art";
import { GuardianApprovalForm } from "@/components/accounts/guardian-registration";
import { guardianRegistrationConfigured, teenSignupConfigured } from "@/lib/accounts/guardian-registration";
import { guardianVerifierConfigured } from "@/lib/accounts/guardian-verifier";
import pageDesign from "@/components/ui/page-design.module.css";
import "../accounts.css";

export const metadata: Metadata = { title: "Guardian approval", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function GuardianPage({ searchParams }: { searchParams: Promise<{ view?: string; review?: string }> }) {
  if (!guardianRegistrationConfigured()) notFound();
  const { view, review } = await searchParams;
  if (view !== "withdraw" && !teenSignupConfigured()) notFound();
  return <main id="main" data-nav-tone="canvas" data-ambient-active="false" className={`${pageDesign.page} accounts-page`}>
    <section className="accounts-card accounts-auth-shell accounts-fixed-shell" data-signup="true">
      <div className="accounts-art-frame"><AccountArt fixedQuote /></div>
      <div className="accounts-form-wrap"><GuardianApprovalForm withdraw={view === "withdraw"} reference={typeof review === "string" ? review : ""} online={guardianVerifierConfigured()} /></div>
    </section>
  </main>;
}
