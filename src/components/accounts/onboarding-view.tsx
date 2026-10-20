import { AccountArt } from "./account-art";
import { ProfileForm } from "./profile-form";
import pageDesign from "@/components/ui/page-design.module.css";

export function OnboardingView({ username = "", marketing = false }: { username?: string; marketing?: boolean }) {
  return <main id="main" className={`${pageDesign.page} accounts-page`} data-nav-tone="canvas" data-ambient-active="false">
    <section className="accounts-card accounts-auth-shell accounts-onboarding-shell" data-signup="true">
      <div className="accounts-art-frame"><div className="accounts-art-motion"><AccountArt fixedQuote /></div></div>
      <div className="accounts-form-wrap"><ProfileForm username={username} marketing={marketing} /></div>
    </section>
  </main>;
}
