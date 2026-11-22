"use client";

import { useState, type FormEvent } from "react";
import styles from "./guardian-registration.module.css";

export function GuardianReviewForm({ teenSignup }: { teenSignup: boolean }) {
  const [busy, setBusy] = useState(false);
  const [approve, setApprove] = useState(false);
  const [kind, setKind] = useState<"guardian" | "adult">(teenSignup ? "guardian" : "adult");
  const [result, setResult] = useState<{ text: string; error?: boolean } | null>(null);

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/admin/guardian-review", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind, reference: String(fields.get("reference")).trim(), evidence: String(fields.get("evidence")).trim(),
          verifiedEmail: fields.get("verifiedEmail"), approve, verified: fields.get("verified") === "on",
        }),
      });
      const body = await response.json();
      if (!response.ok) setResult({ text: body.error || "The review could not be saved.", error: true });
      else {
        setResult({ text: approve ? "Approval recorded. The applicant can continue on the original browser with the confirmed email." : "Request closed." });
        form.reset();
        setApprove(false);
      }
    } catch { setResult({ text: "The review could not be saved. Please try again.", error: true }); }
    finally { setBusy(false); }
  }

  return <form className={`${styles.panel} ${styles.reviewForm}`} onSubmit={review} aria-busy={busy}>
    <fieldset className={styles.reviewFields} disabled={busy}>
      <div className={styles.reviewSelect}>
        <label htmlFor="signup-review-kind">Request type</label>
        <select id="signup-review-kind" value={kind} onChange={event => setKind(event.target.value === "adult" ? "adult" : "guardian")}>
          {teenSignup && <option value="guardian">Parent or guardian approval</option>}<option value="adult">18+ age check</option>
        </select>
      </div>
      <label>Review reference<input name="reference" required maxLength={36} autoComplete="off" /></label>
      <label>Internal verification record<input name="evidence" required placeholder="GV-…" maxLength={63} autoComplete="off" /></label>
      <div className={styles.reviewSelect}>
        <label htmlFor="signup-review-decision">Decision</label>
        <select id="signup-review-decision" value={approve ? "approve" : "close"} onChange={event => setApprove(event.target.value === "approve")}>
          <option value="close">Close request</option><option value="approve">Approve signup</option>
        </select>
      </div>
      {approve && <>
        <label>Confirmed signup email<input name="verifiedEmail" type="email" required maxLength={254} autoComplete="off" /></label>
        <label className={styles.check} key={kind}>
          <input name="verified" type="checkbox" required />
          <span>{kind === "adult"
            ? "I verified the applicant’s identity and confirmed they are at least 18 and control this email address."
            : "I verified the adult’s identity, age and authority to act for this teen. I matched them to the submitted permission and confirmed the teen’s signup email with them."}</span>
        </label>
      </>}
    </fieldset>
    <button className="accounts-submit" type="submit" disabled={busy}>{busy ? "Saving…" : "Record decision"}</button>
    {result && <p className={styles.notice} data-error={result.error} role={result.error ? "alert" : "status"}>{result.text}</p>}
  </form>;
}

export function ExistingAccountAgeReviewForm() {
  const [restore, setRestore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; error?: boolean; reference?: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/admin/guardian-review", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: restore ? "restore_adult" : "hold_account",
          reference: String(fields.get("reference")).trim(), evidence: String(fields.get("evidence")).trim(),
          dob: fields.get("dob"), confirmed: fields.get("confirmed") === "on" }),
      });
      const body = await response.json();
      if (!response.ok) setResult({ text: body.error || "The account review could not be saved.", error: true });
      else {
        setResult(restore ? { text: "Adult account access restored." }
          : { text: "Account paused for age review. Save the review ID to restore access after verification.", reference: body.reference });
        form.reset();
      }
    } catch { setResult({ text: "The account review could not be saved. Try again.", error: true }); }
    finally { setBusy(false); }
  }

  return <form className={`${styles.panel} ${styles.reviewForm}`} onSubmit={submit} aria-busy={busy}>
    <fieldset className={styles.reviewFields} disabled={busy}>
      <div className={styles.reviewSelect}>
        <label htmlFor="existing-age-decision">Action</label>
        <select id="existing-age-decision" value={restore ? "restore" : "hold"} onChange={event => { setRestore(event.target.value === "restore"); setResult(null); }}>
          <option value="hold">Pause for age review</option><option value="restore">Restore verified adult account</option>
        </select>
      </div>
      <label>{restore ? "Review ID" : "Account ID"}<input key={String(restore)} name="reference" required maxLength={36} autoComplete="off" /></label>
      <label>{restore ? "Internal verification reference" : "Internal report reference"}<input name="evidence" required placeholder="AR-…" maxLength={63} autoComplete="off" /></label>
      {restore && <label>Verified date of birth<input name="dob" type="date" required /></label>}
      <label className={styles.check} key={String(restore)}>
        <input name="confirmed" type="checkbox" required />
        <span>{restore ? "I verified the account holder’s identity and confirmed they are at least 18."
          : "I checked this account ID and reviewed the reason for checking its age."}</span>
      </label>
    </fieldset>
    <button className="accounts-submit" type="submit" disabled={busy}>{busy ? "Saving…" : restore ? "Restore access" : "Pause account"}</button>
    {result && <p className={styles.notice} data-error={result.error} role={result.error ? "alert" : "status"}>
      <span>{result.text}{result.reference && <> <code>{result.reference}</code></>}</span>
    </p>}
  </form>;
}
