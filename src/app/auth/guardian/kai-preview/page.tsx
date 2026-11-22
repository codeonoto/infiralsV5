import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AccountArt } from "@/components/accounts/account-art";
import { KaiPreview } from "@/components/accounts/kai-preview";
import { kaiPreviewAvailable, kaiPreviewKey, kaiPreviewOrigin, kaiTestSecret } from "@/lib/accounts/kai-preview";
import pageDesign from "@/components/ui/page-design.module.css";
import "../../accounts.css";

export const metadata: Metadata = { title: "Parent approval", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function KaiPreviewPage() {
  const host = (await headers()).get("host");
  if (!kaiPreviewAvailable(host)) notFound();
  // Kai's configured development origin uses localhost, not the numeric loopback host.
  if (host?.startsWith("127.0.0.1")) redirect(`${kaiPreviewOrigin}/auth/guardian/kai-preview`);
  return <main id="main" data-nav-tone="canvas" data-ambient-active="false" className={`${pageDesign.page} accounts-page`}>
    <section className="accounts-card accounts-auth-shell accounts-fixed-shell" data-signup="true">
      <div className="accounts-art-frame"><AccountArt fixedQuote /></div>
      <div className="accounts-form-wrap"><KaiPreview publishableKey={kaiPreviewKey()} serverCheck={Boolean(kaiTestSecret())} /></div>
    </section>
  </main>;
}
