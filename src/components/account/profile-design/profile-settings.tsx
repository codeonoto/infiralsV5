"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { useSearchParams } from "next/navigation";
import { ProfileSigninMethods } from "./profile-signin-methods";
import { ProfileDeleteAccount } from "./profile-delete-account";
import { ProfilePassword } from "./profile-password";
import { ProfileSessions } from "./profile-sessions";
import { useProfileRuntime } from "./profile-runtime";
import { useState } from "react";
import { profileToast } from "./profile-toast";
import { Dialog } from "radix-ui";
import { Envelope, Fingerprint, ShieldCheck, X } from "@phosphor-icons/react";
import { DiscordLogoIcon, GoogleColorLogoIcon } from "@/components/brand-icons";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileNotificationSettings } from "./profile-notification-settings";
import { ProfileUsername } from "./profile-username";
import { profileSettingsSections, type ProfileSettingsId } from "./profile-settings-model";
import styles from "./profile-settings.module.css";

type Props = {
 onNavigate: (section: string) => void; section: ProfileSettingsId; displayName: string; onUsernameChange: (value: string) => void };
const methods = [{ id: "discord", label: "Discord", Icon: DiscordLogoIcon }, { id: "google", label: "Google", Icon: GoogleColorLogoIcon }, { id: "email", label: "Email", Icon: Envelope }];
export function ProfileSettings({ section, displayName, onUsernameChange }: Props) {
  const runtime = useProfileRuntime();
  const accountPane = useSearchParams().get("accountPane");
  const [pane, setPane] = useState(accountPane === "sign-in" ? "sign-in" : accountPane === "delete-account" ? "delete-account" : accountPane === "sessions" ? "sessions" : "username");
  const [securityPane, setSecurityPane] = useState("methods");
  const [pending, setPending] = useState<string[]>([]);
  const [method, setMethod] = useState<string | null>(null);
  const title = profileSettingsSections.find(item => item.id === section)!.label;
  return <section className={styles.workspace} data-account-pane={pane} aria-labelledby="account-setting-title"><header><h1 id="account-setting-title">{title}</h1></header>
    {section === "account" ? <><div className={styles.accountTabs} data-profile-selection>{["username", "sign-in", "sessions", "delete-account"].map(item => <button key={item} aria-pressed={pane === item} onClick={() => setPane(item)}>{item === "sign-in" ? "Sign-in" : item === "sessions" ? "Sessions" : item === "delete-account" ? "Delete account" : "Username"}</button>)}</div><div className={styles.accountGrid}>
      <ProfileUsername displayName={displayName} onUsernameChange={onUsernameChange} />
      <ProfileGlassCard className={`${styles.card} ${styles.authCard}`}><h2>Sign-in and security</h2><div className={styles.securityTabs} data-profile-selection>{["methods", "password", "two-factor"].map(item => <button key={item} aria-pressed={securityPane === item} onClick={() => setSecurityPane(item)}>{item === "methods" ? "Methods" : item === "password" ? "Password" : "Two-factor"}</button>)}</div><div className={styles.authSubcards} data-security-pane={securityPane}><section className={`${styles.subcard} ${styles.authMethods}`}><h3>Sign-in methods</h3>{runtime ? <ProfileSigninMethods /> : <><p>{runtime ? "Manage your current sign-in methods from your private account page. Provider linking is unavailable here." : "Use email, Google or Discord with one account."}</p><div className={styles.loginMethods}>{(runtime ? [] : methods).map(({ id, label, Icon }) => <div key={id}><Icon size={21} aria-hidden="true" /><span><strong>{label}</strong><small>{pending.includes(id) ? "Pending verification" : "Not linked"}</small></span><button aria-label={`${pending.includes(id) ? "Remove" : "Connect"} ${label} sign-in`} onClick={() => { if (pending.includes(id)) setPending(values => values.filter(value => value !== id)); else setMethod(id); }}>{pending.includes(id) ? "Remove" : "Connect"}</button></div>)}</div></>}</section><section className={`${styles.subcard} ${styles.authPassword}`}><h3><Fingerprint size={19} aria-hidden="true" />Password</h3><p>Set or change your account password.</p><ProfilePassword enabled={Boolean(runtime)} /></section><section className={`${styles.subcard} ${styles.authTwoFactor}`}><h3><ShieldCheck size={19} aria-hidden="true" />Two-factor authentication</h3><p>Add another step to protect sign-in.</p><button type="button" onClick={() => profileToast.info("Two-factor authentication is under development.")}>Set up two-factor</button></section></div></ProfileGlassCard>
      <ProfileGlassCard className={`${styles.card} ${styles.sessionsCard}`}><ProfileSessions /></ProfileGlassCard>
      <ProfileGlassCard className={`${styles.card} ${styles.deleteCard}`}><ProfileDeleteAccount /></ProfileGlassCard>
    </div></> : section === "notifications" ? <ProfileNotificationSettings /> : section === "billing" ? <div className={styles.billingGrid}><ProfileGlassCard className={`${styles.card} ${styles.paymentCard}`}><h2>Payments</h2><div className={styles.empty}><p>No payment methods yet.</p><span>Payments will be available when billing launches.</span></div></ProfileGlassCard><ProfileGlassCard className={styles.historyCard}><h2>Transaction history</h2><div className={styles.empty}><p>No transactions yet.</p><span>Your payment history will appear here.</span></div></ProfileGlassCard><ProfileGlassCard className={styles.historyCard}><h2>Coin activity</h2><div className={styles.empty}><p>No coins spent yet.</p><span>Your coin spending activity will appear here.</span></div></ProfileGlassCard></div> : null}
    <Dialog.Root open={method !== null} onOpenChange={open => { if (!open) setMethod(null); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.dialog}><div className={styles.dialogHeading}><Dialog.Title>Connect {methods.find(item => item.id === method)?.label}</Dialog.Title><Dialog.Close aria-label="Close sign-in setup"><X size={19} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>Authentication is not available on this page. You can add a method to the setup list; it will remain pending verification.</Dialog.Description><p>Different email addresses must be verified by signing into both accounts. Existing accounts will never be merged just because their emails match.</p><button onClick={() => { if (method) setPending(values => [...new Set([...values, method])]); setMethod(null); }}>Add to setup list</button></ProfileDialogContent></Dialog.Portal></Dialog.Root>
  </section>;
}



