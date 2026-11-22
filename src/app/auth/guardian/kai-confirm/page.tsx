import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AccountArt } from "@/components/accounts/account-art";
import { KaiParentConfirmation } from "@/components/accounts/kai-parent-confirmation";
import { kaiGuardianConfig } from "@/lib/accounts/kai-guardian";
import { kaiPreviewAvailable } from "@/lib/accounts/kai-preview";
import pageDesign from "@/components/ui/page-design.module.css";
import "../../accounts.css";

export const metadata: Metadata = { title: "Confirm their signup email", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function KaiConfirmationPage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const host = (await headers()).get("host");
  const preview = kaiPreviewAvailable(host) && (await searchParams).preview === "1";
  if (!preview && !kaiGuardianConfig(host)) notFound();
  return <main id="main" data-nav-tone="canvas" data-ambient-active="false" className={`${pageDesign.page} accounts-page`}>
    <section className="accounts-card accounts-auth-shell accounts-fixed-shell" data-signup="true">
      <div className="accounts-art-frame"><AccountArt fixedQuote /></div>
      <div className="accounts-form-wrap"><KaiParentConfirmation preview={preview} /></div>
    </section>
  </main>;
}
