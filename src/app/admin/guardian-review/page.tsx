import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExistingAccountAgeReviewForm, GuardianReviewForm } from "@/components/accounts/guardian-review-form";
import { guardianRegistrationConfigured, teenSignupConfigured } from "@/lib/accounts/guardian-registration";
import { requireAdminIdentity } from "@/lib/esports/admin-page-access";
import design from "@/components/ui/page-design.module.css";
import "../../auth/accounts.css";

export const metadata: Metadata = { title: "Signup review", robots: { index: false, follow: false } };

export default async function GuardianReviewPage() {
  if (!guardianRegistrationConfigured() || (await requireAdminIdentity()).role !== "owner") notFound();
  return <main id="main" className={`${design.page} accounts-signup-review`}>
    <section className={design.section}>
      <h1>Signup review</h1>
      <p>Record a completed age or guardian check. Use the internal verification reference. Keep ID numbers and document copies in the approved verification system.</p>
      <GuardianReviewForm teenSignup={teenSignupConfigured()} />
      <h2>Existing accounts</h2>
      <p>Pause an account when there’s a credible question about its age. Restore adult access after verification.</p>
      <ExistingAccountAgeReviewForm />
    </section>
  </main>;
}
