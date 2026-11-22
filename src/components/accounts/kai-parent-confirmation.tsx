"use client";

import { ArrowLeft, ShieldCheck } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import styles from "./guardian-registration.module.css";

export function KaiParentConfirmation({ preview }: { preview: boolean }) {
  const [key, setKey] = useState("");
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [state, setState] = useState<"loading" | "pending" | "approved" | "closed">(preview ? "pending" : "loading");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [withdrawal, setWithdrawal] = useState("");

  useEffect(() => {
    if (preview) return;
    const controller = new AbortController();
    const invite = new URLSearchParams(location.hash.slice(1)).get("key");
    void (async () => {
      try {
        if (!invite || !/^[a-f0-9]{64}$/.test(invite)) throw new Error("Open the confirmation link INFIRALS sent to your inbox.");
        const response = await fetch("/auth/guardian/kai-confirm/action", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "status", key: invite }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
        });
        const result = await response.json();
        if (!response.ok || !["pending", "approved"].includes(result.status)) throw new Error(result.error || "This link is unavailable.");
        if (controller.signal.aborted) return;
        setKey(invite);
        setState(result.status);
      } catch (failure) {
        if (controller.signal.aborted) return;
        setState("closed");
        setError(failure instanceof Error ? failure.message : "Couldn’t open the confirmation. Try again.");
      }
    })();
    return () => controller.abort();
  }, [preview]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !accepted) return;
    if (preview) { setState("approved"); setEmail(""); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/auth/guardian/kai-confirm/action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", key, childEmail: email, accepted: true }),
        signal: AbortSignal.timeout(12_000),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Couldn’t approve this signup. Try again.");
      setWithdrawal(`${location.origin}/auth/guardian?view=withdraw#key=${result.withdrawal}`);
      setEmail("");
      setState("approved");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t approve this signup. Try again.");
    } finally { setBusy(false); }
  }

  return <div className={`accounts-auth-step ${styles.panel} ${styles.verificationPanel}`} aria-busy={busy || state === "loading"}>
    {preview && <Link className="accounts-step-back" href="/auth/guardian/kai-preview">
      <ArrowLeft size={16} aria-hidden="true" />Back to Kai
    </Link>}
    <header className={styles.intro}>
      <h1>{state === "closed" ? "Check your approval link" : state === "approved" ? preview ? "Preview complete" : "Signup approved" : "Confirm their signup email"}</h1>
      {state === "pending" && <p>Kai handles the parent check. Here you choose which email your teen can use for their private INFIRALS account.</p>}
      {state === "approved" && <p>{preview ? "In signup, your teen would now return to their original tab and select Check approval." : "Ask your teen to select Check approval in their original signup tab, then sign up with the address you approved."}</p>}
    </header>
    {state === "loading" && <p className={styles.stepHint} role="status">Checking your link…</p>}
    {error && <p className={styles.notice} data-error role="alert">{error}</p>}
    {state === "pending" && <form className={styles.parentForm} onSubmit={submit}>
      <div className={styles.parentField}>
          <label htmlFor="kai-child-email">Teen’s signup email</label>
          <input id="kai-child-email" type="email" autoComplete="off" maxLength={254} required
            value={email} disabled={busy} aria-describedby="kai-child-email-help"
            onChange={event => setEmail(event.target.value)} />
          <p id="kai-child-email-help" className={styles.birthdateHint}>Use your teen’s own address. If they’ll use Google or Discord, enter the address on that account.</p>
      </div>
      <label className={styles.check}>
        <input type="checkbox" checked={accepted} required disabled={busy} onChange={event => setAccepted(event.target.checked)} />
        <span>I’m the parent or legal guardian. I give permission for this teen to create a private INFIRALS account using this email.</span>
      </label>
      <Button className="accounts-submit" type="submit" disabled={busy || !accepted || !email.trim()}>{busy ? "Confirming…" : "Approve signup email"}</Button>
    </form>}
    {withdrawal && <div className={styles.notice}>
      <ShieldCheck size={16} aria-hidden="true" />
      <p>Save your <a href={withdrawal}>withdrawal link</a> privately so you can revoke permission later.</p>
    </div>}
    <div className={styles.kaiFooter}>
      <Link className={styles.quiet} href="/privacy#guardian-signup">Parent approval and privacy</Link>
    </div>
  </div>;
}
