"use client";
import { LeverSwitch } from "@/components/ui/lever-switch";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LegalPolicyDialog } from "./legal-policy-dialog";
import { BirthdatePicker } from "./birthdate-picker";
import { notify } from "@/components/ui/site-toaster";
import { authSubmissionErrors } from "@/lib/accounts/field-validation";
import { normalizeUsername, validUsername, validBirthdate } from "@/lib/accounts/profile";

export function ProfileForm({ username = "", marketing = false }: { username?: string; marketing?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(username);
  const [dob, setDob] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const [updates, setUpdates] = useState(marketing);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const setError = (description: string) => description ? notify.error(description, { id: "auth-error" }) : notify.dismiss("auth-error");
  const accessibility = (name: string) => ({ "aria-invalid": Boolean(fieldErrors[name]) });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setError("");
    const errors = authSubmissionErrors(event.currentTarget.querySelectorAll<HTMLInputElement>("input"));
    setFieldErrors(errors);
    if (Object.keys(errors).length) { notify.error(Object.values(errors).join(" "), { id: "auth-validation" }); return; }
    notify.dismiss("auth-validation");
    if (!terms || !validUsername(normalizeUsername(name))) { setError("Choose a valid username and accept the Terms of Service and Privacy Policy."); return; }
    if (!validBirthdate(dob)) { setFieldErrors(current => ({ ...current, dob: "Enter a valid date of birth that is not in the future." })); setError("Enter a valid date of birth that is not in the future."); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch("/account/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: name, dob, marketingOptIn: updates, termsAccepted: terms }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Couldn’t save your profile."); setBusy(false); }
      else { router.replace("/account/profile/edit"); return; }
    } catch { setError("Connection interrupted. Please try again."); setBusy(false); }
    finally { /* Keep setup mounted until navigation completes after success. */ }
  }
  return <div className="accounts-reference-form accounts-onboarding-form" aria-busy={busy}><h1>Choose your username</h1><p className="accounts-subtitle">Your name in the INFIRALS community. It can be different from your Google or Discord name.</p><form noValidate onSubmit={save}>
    <label htmlFor="profile-username"><span>Username <strong className="accounts-required-mark" aria-hidden="true">*</strong></span><input id="profile-username" name="username" {...accessibility("username")} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Choose your username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,23}" value={name} disabled={busy} onChange={event => setName(event.target.value)} /></label>
    <div className="accounts-dob-field"><label htmlFor="profile-dob"><span>Date of birth <strong className="accounts-required-mark" aria-hidden="true">*</strong></span></label><BirthdatePicker value={dob} max={today} disabled={busy} invalid={Boolean(fieldErrors.dob)} describedBy="profile-dob-help" onChange={setDob} /><span id="profile-dob-help" className="accounts-field-help">Your date of birth stays private and won’t appear on your public profile.</span></div>
    <div className="accounts-preferences-space"><label className="accounts-checkbox"><LeverSwitch checked={updates} disabled={busy} onChange={event => setUpdates(event.target.checked)} /><span>I’d like to receive INFIRALS news and updates by email.</span></label><label className="accounts-checkbox"><LeverSwitch name="terms" {...accessibility("terms")} required checked={terms} disabled={busy} onChange={event => setTerms(event.target.checked)} /><span>I agree to the <LegalPolicyDialog policy="terms" /> and <LegalPolicyDialog policy="privacy" /> <strong className="accounts-required-mark" aria-hidden="true">*</strong></span></label></div>
    <button className="accounts-submit" type="submit" disabled={busy}>{busy ? "Saving…" : "Finish setup"}</button>
  </form></div>;
}
