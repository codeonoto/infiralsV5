"use client";

import { Flag, X } from "@phosphor-icons/react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useId, type FormEvent } from "react";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import styles from "./profile-report.module.css";

const supportEmail = "help@infirals.in";
const reasons = ["Impersonation", "Harassment", "Exposed personal information", "Child safety", "Copyright", "Other"];

export function ProfileReport({ username, mode, fontClass }: {
  username: string;
  mode: "light" | "dark";
  fontClass: string;
}) {
  const profileUrl = `https://infirals.in/u/${username}`;
  const detailsHint = useId();

  function openEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const reason = String(data.get("reason") ?? "");
    const details = String(data.get("details") ?? "").trim();
    if (!reasons.includes(reason)) return;

    const subject = encodeURIComponent(`Profile report for @${username}`);
    const body = encodeURIComponent(`Profile: ${profileUrl}\r\nReason: ${reason}\r\n\r\n${details}`);
    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
  }

  return <Dialog.Root>
    <Dialog.Trigger asChild>
      <button type="button"><Flag size={16} aria-hidden="true" />Report profile</button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <ProfileDialogOverlay />
      <ProfileDialogContent className={`${fontClass} ${styles.dialog}`} data-profile-theme={mode}>
        <div className={styles.heading}>
          <Dialog.Title>Report @{username}</Dialog.Title>
          <Dialog.Close aria-label="Close report"><X size={18} aria-hidden="true" /></Dialog.Close>
        </div>
        <Dialog.Description>Choose a reason and open a draft in your email app. Send it there to submit your report.</Dialog.Description>
        <form className={styles.form} onSubmit={openEmail}>
          <label>Reason
            <select name="reason" defaultValue="" required>
              <option value="" disabled>Select a reason</option>
              {reasons.map(reason => <option key={reason}>{reason}</option>)}
            </select>
          </label>
          <label><span>What happened? <small>(optional)</small></span>
            <textarea name="details" rows={3} maxLength={600} aria-describedby={detailsHint} />
          </label>
          <p id={detailsHint}>Share only what we need to find the issue. Keep passwords, ID documents and sensitive images out of the report.</p>
          <div className={styles.actions}>
            <Link href="/terms#profile-reports">How reports are handled</Link>
            <button type="submit">Open email draft</button>
          </div>
        </form>
        <p className={styles.fallback}>You can also email <a href={`mailto:${supportEmail}`}>{supportEmail}</a> and include the profile link.</p>
      </ProfileDialogContent>
    </Dialog.Portal>
  </Dialog.Root>;
}
