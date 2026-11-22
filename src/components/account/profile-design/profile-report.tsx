"use client";

import { CheckCircle, Flag, X } from "@phosphor-icons/react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useId, useRef, useState, type FormEvent } from "react";
import { Turnstile } from "@/components/accounts/turnstile";
import { profileReportEmail, profileReportReasons } from "@/lib/member-profile/report-options";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import { ProfileSelect, stringOptions } from "./profile-form-controls";
import styles from "./profile-report.module.css";

const reasonOptions = stringOptions([...profileReportReasons]);

export function ProfileReport({ username, mode, fontClass }: {
  username: string;
  mode: "light" | "dark";
  fontClass: string;
}) {
  const detailsHint = useId();
  const reasonId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const pending = useRef<{ draft: string; id: string } | null>(null);
  const sending = useRef(false);

  function changeOpen(next: boolean) {
    if (sending.current) return;
    if (!next) {
      setToken("");
      setReason("");
      setError("");
      setReference("");
    }
    setOpen(next);
  }

  async function sendReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || !token) return;
    if (!reason) {
      setError("Choose a reason for your report.");
      return;
    }
    const data = new FormData(event.currentTarget);
    const fields = {
      username,
      reason,
      fullName: String(data.get("fullName") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      details: String(data.get("details") ?? "").trim(),
    };
    const draft = JSON.stringify(fields);
    if (pending.current?.draft !== draft) pending.current = { draft, id: crypto.randomUUID() };
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/profile-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, requestId: pending.current.id, token }),
        signal: AbortSignal.timeout(25000),
      });
      const result = await response.json();
      if (response.ok && typeof result.reference === "string") {
        pending.current = null;
        setReference(result.reference);
      } else {
        setError(typeof result.error === "string" ? result.error : "We couldn’t send your report. Try again.");
      }
    } catch {
      setError("We couldn’t confirm your report was sent. Try again.");
    } finally {
      setToken("");
      setAttempt(value => value + 1);
      sending.current = false;
      setBusy(false);
    }
  }

  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Trigger asChild>
      <button type="button"><Flag size={16} aria-hidden="true" />Report profile</button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <ProfileDialogOverlay />
      <ProfileDialogContent className={`${fontClass} ${styles.dialog}`} data-profile-theme={mode}>
        <div className={styles.heading}>
          <Dialog.Title>{reference ? "Report sent" : `Report @${username}`}</Dialog.Title>
          <Dialog.Close disabled={busy} aria-label="Close report"><X size={18} aria-hidden="true" /></Dialog.Close>
        </div>
        <Dialog.Description>{reference ? "INFIRALS support will use the email you provided if they need to follow up." : "Tell us what happened. INFIRALS support will use your email to follow up."}</Dialog.Description>
        {reference ? <div className={styles.receipt} role="status">
          <CheckCircle size={22} aria-hidden="true" />
          <div>Report reference <strong>{reference}</strong></div>
        </div> : <>
        <form className={styles.form} onSubmit={sendReport}>
          <div className={styles.field}>
            <label htmlFor={reasonId}>Reason</label>
            <ProfileSelect id={reasonId} label="Reason" value={reason} onChange={setReason} options={reasonOptions}
              placeholder="Choose a reason" disabled={busy} theme={mode} fontClass={fontClass} />
          </div>
          <div className={styles.contact}>
            <label>Full name<input name="fullName" autoComplete="name" maxLength={120} required disabled={busy} /></label>
            <label>Reply email<input name="email" type="email" autoComplete="email" maxLength={254} required disabled={busy} /></label>
          </div>
          <label>What happened?
            <textarea name="details" rows={3} maxLength={1000} aria-describedby={detailsHint} required disabled={busy} />
          </label>
          <p id={detailsHint}>Share only what we need to find the issue. Keep passwords, ID documents and sensitive images out of the report.</p>
          <Turnstile onToken={setToken} attempt={attempt} action="profile_report" theme={mode} />
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.actions}>
            <Link href="/terms#profile-reports">How reports are handled</Link>
            <button type="submit" disabled={busy || !token}>{busy ? "Sending…" : "Send report"}</button>
          </div>
        </form>
        <p className={styles.fallback}>You can also email <a href={`mailto:${profileReportEmail}`}>{profileReportEmail}</a> and include the profile link.</p>
        </>}
      </ProfileDialogContent>
    </Dialog.Portal>
  </Dialog.Root>;
}
