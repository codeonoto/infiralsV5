"use client";

import { ProfileTooltip } from "./profile-tooltip";
import { Keyboard } from "@phosphor-icons/react";
import styles from "./profile-verification-badge.module.css";

/** Verified provider ownership, with explicitly labelled fixture examples. */
export function ProfileStatusBadge({ children }: { children: React.ReactNode }) {
  return <ProfileTooltip align="center" trigger={<span className={`${styles.badge} ${styles.neutral} ${styles.manual}`} tabIndex={0} aria-label={String(children)} data-profile-status><Keyboard size={12} aria-hidden="true" /></span>}><div className={styles.tooltip}><strong>{children}</strong><p>Entered by the profile owner; this value has not been confirmed by the provider.</p></div></ProfileTooltip>;
}
export function ProfileVerificationBadge({ example, verified }: { example?: boolean; verified?: boolean }) {
  const unverified = !verified && !example;
  const label = unverified ? "Unverified account" : verified ? "Verified account" : "Verified badge design example";
  return <ProfileTooltip align="center" trigger={<span className={`${styles.badge} ${unverified ? styles.neutral : ""}`} role="button" tabIndex={0} aria-label={label} data-profile-verification onClick={event=>{if(event.currentTarget.closest("button"))event.stopPropagation();}} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();event.currentTarget.click();}}}>
    <svg viewBox="0 0 32 38" width="20" height="24" fill="none" aria-hidden="true">
      <path d="m9 24-3 12 10-5 10 5-3-12" fill="currentColor" opacity=".55"/>
      <path d="m16 1 3 2 4-.1 2 3.5 3.5 2 .1 4 2 3.6-2 3.5-.1 4-3.5 2-2 3.5-4-.1-3 2-3-2-4 .1-2-3.5-3.5-2-.1-4L1.4 16l2-3.6.1-4 3.5-2 2-3.5 4 .1L16 1Z" stroke="currentColor" strokeWidth="1.4"/>
      <circle cx="16" cy="16" r="10.7" fill="currentColor" opacity=".2"/>
      <path d="m10.5 16 3.5 3.5 7.5-7.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </span>}><div className={styles.tooltip}><strong>{label}</strong><p>{unverified ? "Account ownership has not been confirmed through the provider." : verified ? "Connected through the provider and synced with the real account. Ownership verified; this is not an endorsement." : "Design example only. No real account has been verified."}</p></div></ProfileTooltip>;
}
