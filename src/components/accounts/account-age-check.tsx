"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BirthdatePicker } from "./birthdate-picker";
import { GuardianSignupChoice } from "./guardian-registration";

export function AccountAgeCheck({ teenSignup }: { teenSignup: boolean }) {
  const router = useRouter();
  const [dob, setDob] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [guardianRequired, setGuardianRequired] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedDob = new FormData(event.currentTarget).get("dob");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/account/age", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dob: submittedDob }),
      });
      const result = await response.json();
      if (!response.ok) setError(result.error || "We couldn’t save your age. Try again.");
      else if (result.status === "guardian_required") { setDob(""); setGuardianRequired(true); }
      else router.refresh();
    } catch {
      setError("Connection interrupted. Try again.");
    } finally { setBusy(false); }
  }

  if (guardianRequired) return <>
    <button type="button" className="accounts-back-button" onClick={() => setGuardianRequired(false)}>Back to age confirmation</button>
    <GuardianSignupChoice legacy teenSignup={teenSignup} />
  </>;

  return <div className="accounts-reference-form accounts-onboarding-form" aria-busy={busy}>
    <h1>Confirm your age</h1>
    <p className="accounts-subtitle">Add your date of birth to continue.{teenSignup ? " If you’re under 18, you’ll need permission from a parent or legal guardian." : " Under-18 signup is paused."}</p>
    <form onSubmit={submit}>
      <div className="accounts-dob-field">
        <label htmlFor="profile-dob">Date of birth</label>
        <BirthdatePicker value={dob} max={new Date().toISOString().slice(0, 10)} disabled={busy}
          invalid={Boolean(error)} describedBy="account-age-help" onChange={value => { setDob(value); setError(""); }} />
        <span id="account-age-help" className="accounts-field-help">Your date of birth stays private.</span>
      </div>
      {error && <p className="accounts-error" role="alert">{error}</p>}
      <button className="accounts-submit" type="submit" disabled={busy}>{busy ? "Saving…" : "Continue"}</button>
      {teenSignup && <button type="button" className="accounts-text-button" disabled={busy} onClick={() => setGuardianRequired(true)}>Continue with guardian approval</button>}
    </form>
  </div>;
}
