"use client";
import { LeverSwitch } from "@/components/ui/lever-switch";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LegalPolicyDialog } from "./legal-policy-dialog";
import { BirthdatePicker } from "./birthdate-picker";
import { SignOut } from "./sign-out";
import { notify } from "@/components/ui/site-toaster";
import { authSubmissionErrors } from "@/lib/accounts/field-validation";
import { authDraftKey } from "@/lib/accounts/auth-view";
import { normalizeUsername, registrationDate, validUsername, validBirthdate } from "@/lib/accounts/profile";

export function ProfileForm({ username = "", birthdate = "", birthdateLocked = false, marketing = false, privateAccount = false, destination }: {
  username?: string; birthdate?: string; birthdateLocked?: boolean; marketing?: boolean; privateAccount?: boolean; destination?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(username);
  const [dob, setDob] = useState(birthdate);
  const today = registrationDate();
  const [updates, setUpdates] = useState(marketing);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const setError = (description: string) => description ? notify.error(description, { id: "auth-error" }) : notify.dismiss("auth-error");
  const accessibility = (name: string) => ({ "aria-invalid": Boolean(fieldErrors[name]) });

  useEffect(() => {
    try { sessionStorage.removeItem(authDraftKey); } catch { /* Setup works without browser storage. */ }
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setError("");
    const errors = authSubmissionErrors(event.currentTarget.querySelectorAll<HTMLInputElement>("input"));
    setFieldErrors(errors);
    if (Object.keys(errors).length) { notify.error(Object.values(errors).join(" "), { id: "auth-validation" }); return; }
    notify.dismiss("auth-validation");
    if (!terms || !validUsername(normalizeUsername(name))) { setError("Choose a valid username and accept the Terms of Service and Privacy Policy."); return; }
    if (!validBirthdate(dob, today)) { setFieldErrors(current => ({ ...current, dob: "Enter a valid date of birth that is not in the future." })); setError("Enter a valid date of birth that is not in the future."); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch("/account/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: name, dob, marketingOptIn: !privateAccount && updates, termsAccepted: terms }) });
      const result = await response.json();
      if (!response.ok) {
        if (result.code === "guardian_required" && !privateAccount) {
          router.replace("/account");
          router.refresh();
          return;
        }
        else setError(result.error || "Couldn’t save your profile.");
        setBusy(false);
      }
      else { router.replace(privateAccount ? "/account" : destination ?? "/account/profile/edit"); return; }
    } catch { setError("Connection interrupted. Please try again."); setBusy(false); }
    finally { /* Keep setup mounted until navigation completes after success. */ }
  }
  return <div className="accounts-reference-form accounts-onboarding-form" aria-busy={busy}><h1>Finish your account setup</h1><p className="accounts-subtitle">{birthdateLocked ? "Choose your INFIRALS username." : "Choose a username and enter your date of birth."}</p><form noValidate onSubmit={save}>
    <label htmlFor="profile-username"><span>Username <strong className="accounts-required-mark" aria-hidden="true">*</strong></span><input id="profile-username" name="username" {...accessibility("username")} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Choose your username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,23}" value={name} disabled={busy} onChange={event => setName(event.target.value)} /></label>
    {!birthdateLocked && <div className="accounts-dob-field"><label htmlFor="profile-dob"><span>Date of birth <strong className="accounts-required-mark" aria-hidden="true">*</strong></span></label><BirthdatePicker value={dob} max={today} disabled={busy} invalid={Boolean(fieldErrors.dob)} describedBy="profile-dob-help" onChange={setDob} /><span id="profile-dob-help" className="accounts-field-help">Your date of birth stays private and won’t appear on your public profile.</span></div>}
    <div className="accounts-preferences-space">
      {!privateAccount && <label className="accounts-checkbox">
        <LeverSwitch checked={updates} disabled={busy} onChange={event => setUpdates(event.target.checked)} />
        <span>I’d like to receive INFIRALS news and updates by email.</span>
      </label>}
      <label className="accounts-checkbox">
        <LeverSwitch name="terms" {...accessibility("terms")} required checked={terms} disabled={busy} onChange={event => setTerms(event.target.checked)} />
        <span>I agree to the <LegalPolicyDialog policy="terms" /> and <LegalPolicyDialog policy="privacy" /> <strong className="accounts-required-mark" aria-hidden="true">*</strong></span>
      </label>
    </div>
    <button className="accounts-submit" type="submit" disabled={busy}>{busy ? "Saving…" : "Finish setup"}</button>
  </form><div className="accounts-switch-space"><SignOut className="accounts-text-button" /></div></div>;
}
