import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { AccountArt } from "@/components/accounts/account-art";
import { KaiPreview } from "@/components/accounts/kai-preview";
import { kaiGuardianConfig } from "@/lib/accounts/kai-guardian";
import { guardianCookie, guardianHash } from "@/lib/accounts/guardian-registration";
import pageDesign from "@/components/ui/page-design.module.css";
import "../../accounts.css";

export const metadata: Metadata = { title: "Parent approval", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function KaiGuardianPage() {
  const config = kaiGuardianConfig((await headers()).get("host"));
  if (!config) notFound();
  const canResume = Boolean(guardianHash((await cookies()).get(guardianCookie)?.value));
  return <main id="main" data-nav-tone="canvas" data-ambient-active="false" className={`${pageDesign.page} accounts-page`}>
    <section className="accounts-card accounts-auth-shell accounts-fixed-shell" data-signup="true">
      <div className="accounts-art-frame"><AccountArt fixedQuote /></div>
      <div className="accounts-form-wrap"><KaiPreview publishableKey={config.key} serverCheck canResume={canResume} live /></div>
    </section>
  </main>;
}
