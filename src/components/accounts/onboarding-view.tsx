import { AccountArt } from "./account-art";
import { ProfileForm } from "./profile-form";
import pageDesign from "@/components/ui/page-design.module.css";

export function OnboardingView({ username = "", birthdate = "", birthdateLocked = false, marketing = false, privateAccount = false, destination }: {
  username?: string; birthdate?: string; birthdateLocked?: boolean; marketing?: boolean; privateAccount?: boolean; destination?: string;
}) {
  return <main id="main" className={`${pageDesign.page} accounts-page`} data-nav-tone="canvas" data-ambient-active="false">
    <section className="accounts-card accounts-auth-shell accounts-onboarding-shell" data-signup="true">
      <div className="accounts-art-frame"><div className="accounts-art-motion"><AccountArt fixedQuote /></div></div>
      <div className="accounts-form-wrap"><ProfileForm username={username} birthdate={birthdate} birthdateLocked={birthdateLocked}
        marketing={marketing} privateAccount={privateAccount} destination={destination} /></div>
    </section>
  </main>;
}
