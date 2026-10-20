"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { useState, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { X } from "@phosphor-icons/react";
import { Turnstile } from "@/components/accounts/turnstile";
import { useProfileRuntime } from "./profile-runtime";
import { profileToast } from "./profile-toast";
import styles from "./profile-settings.module.css";

export function ProfilePassword({ enabled, addOnly = false, triggerLabel = "Manage password" }: { enabled: boolean; addOnly?: boolean; triggerLabel?: string }) {
  const runtime = useProfileRuntime();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  function reset() { setPassword(""); setConfirmation(""); setError(""); setSent(false); setCode(""); setToken(""); setAttempt(value => value + 1); }
  async function request(body: object) {
    const response = await fetch(addOnly ? "/api/account/email" : "/api/account/password", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-Profile-Owner": runtime?.ownerKey ?? "" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) throw Error(result.error ?? "Password settings are unavailable.");
    return result;
  }
  async function changeOpen(value: boolean) {
    if (busy) return;
    reset(); setHasPassword(null); setOpen(value);
    if (!value) return;
    setBusy(true);
    try { const status = await request({ action: "status" }); setHasPassword(status.hasPassword); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Password settings are unavailable."); }
    finally { setBusy(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || hasPassword === null || (addOnly && hasPassword)) return;
    if (sent && (password.length < 12 || password.length > 128)) { setError("Use between 12 and 128 characters."); return; }
    if (sent && password !== confirmation) { setError("Passwords do not match."); return; }
    setBusy(true);
    setError("");
    try {
      if (!sent) {
        await request({ action: "send", captchaToken: token, mode: hasPassword ? "change" : "add" });
        setSent(true); setToken("");
        profileToast.info("OTP sent to your account email.");
        return;
      }
      await request({ action: "save", code, password, mode: hasPassword ? "change" : "add" });
      reset();
      setOpen(false);
      window.dispatchEvent(new Event("profile-password-updated"));
      profileToast.success(hasPassword ? "Password changed." : "Password added. Email sign-in is connected.");
    } catch (failure) { reset(); setError(failure instanceof Error ? failure.message : "Could not reach the account service. Please try again."); }
    finally { setBusy(false); }
  }

  return <Dialog.Root open={open} onOpenChange={value => void changeOpen(value)}>
    <Dialog.Trigger asChild><button type="button" onClick={event => { if (!enabled) { event.preventDefault(); profileToast.error("Sign in to manage your password."); } }}>{triggerLabel}</button></Dialog.Trigger>
    <Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.dialog} onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
      <div className={styles.dialogHeading}><Dialog.Title>{hasPassword === null ? "Manage password" : hasPassword ? "Change password" : "Add password"}</Dialog.Title><Dialog.Close disabled={busy} aria-label="Close password settings"><X size={19} aria-hidden="true" /></Dialog.Close></div>
      <Dialog.Description>{hasPassword === null ? "Checking your sign-in settings…" : addOnly && hasPassword ? "Email sign-in is already connected. Use Manage password to change your password." : sent ? "Enter your email OTP and a new password with 12–128 characters." : hasPassword ? "Verify your account email with an OTP to change your password." : "Add a password to enable email sign-in. An OTP will be sent to your verified account email."}</Dialog.Description>
      <form onSubmit={save}>
        {hasPassword !== null && !(addOnly && hasPassword) && (!sent ? <Turnstile onToken={setToken} attempt={attempt} /> : <>
        <label className={styles.field}>Email OTP<input name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" required minLength={6} maxLength={10} value={code} disabled={busy} onChange={event => setCode(event.target.value)} /></label>
        <label className={styles.field}>New password<input type="password" name="new-password" autoComplete="new-password" required minLength={12} maxLength={128} value={password} disabled={busy} onChange={event => setPassword(event.target.value)} /></label>
        <label className={styles.field}>Confirm new password<input type="password" name="confirm-password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmation} disabled={busy} aria-invalid={Boolean(error)} aria-describedby={error ? "profile-password-error" : undefined} onChange={event => setConfirmation(event.target.value)} /></label>
        <button type="button" disabled={busy} onClick={reset}>Request a new code</button></>)}
        {error && <p id="profile-password-error" role="alert">{error}</p>}
        <div className={styles.actions}><Dialog.Close disabled={busy} type="button">Cancel</Dialog.Close>{!(addOnly && hasPassword) && <button type="submit" disabled={busy || hasPassword === null || (!sent && !token)}>{busy ? "Please wait…" : sent ? hasPassword ? "Verify and change password" : "Verify and add password" : "Send email OTP"}</button>}</div>
      </form>
    </ProfileDialogContent></Dialog.Portal>
  </Dialog.Root>;
}
