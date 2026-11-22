"use client";

import {
  KidAgeGate, KidAgeGateError, KidAgeGateFail, KidAgeGatePass, KidAgeGatePending, KidAgeGateProhibited,
  KidCoreProvider, KidSessionProvider, KidSessionVerifyAge, KidSessionVerifyAgeError,
  KidSessionVerifyAgeFail, KidSessionVerifyAgePass, KidSessionVerifyAgePending,
} from "@k-id/core-react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { registrationDate } from "@/lib/accounts/profile";
import { KaiAttribution, kaiAppearance, kaiDeclaration } from "./kai-preview";
import { Turnstile } from "./turnstile";
import { AccountDialog } from "./account-dialog";
import styles from "./guardian-registration.module.css";

export type KaiAdultView = { publishableKey?: string; configured: boolean; reviewOnly: boolean; turnstileSiteKey?: string };
type Status = "ready" | "started" | "verification_needed" | "pending" | "approved" | "closed";
type Progress = { status: Status; sessionId?: string; challengeId?: string };

const initial: Progress = { status: "ready" };
const adultLocalization = {
  verifyAge: {
    title: "Your email for Kai",
    description: "Kai will email you a link to verify that you’re 18 or older.",
    emailPlaceholder: "",
    submit: "Send verification link",
    submitting: "Sending link…",
  },
};

function CheckCompleted({ onCheck }: { onCheck: () => void }) {
  useEffect(() => { onCheck(); }, [onCheck]);
  return <p className={styles.stepHint} role="status">Checking your verification with Kai…</p>;
}

export function KaiAdultVerification({ dob, config, onBack, onApproved }: {
  dob: string; config: KaiAdultView; onBack: () => void; onApproved: () => void;
}) {
  const [progress, setProgress] = useState<Progress>(initial);
  const [loading, setLoading] = useState(config.configured);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState(0);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(false);
  const claimed = useRef<string | null>(null);
  const currentRequest = useRef<AbortController | null>(null);
  const onToken = useCallback((value: string) => setToken(value), []);
  const today = registrationDate();
  const age = Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - Number(today.slice(5) < dob.slice(5));

  const update = useCallback(async (action: "begin" | "status" | "claim", extra: object = {}) => {
    if (currentRequest.current) return;
    const pending = new AbortController();
    currentRequest.current = pending;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/auth/signup/age", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dob, action, ...extra }),
        signal: AbortSignal.any([pending.signal, AbortSignal.timeout(15_000)]),
      });
      const result = await response.json() as Progress & { error?: string };
      if (!response.ok) {
        if (response.status === 409) { setRetry(true); setProgress(initial); }
        throw new Error(result.error || "Couldn’t confirm your verification. Try again.");
      }
      if (action === "begin") { setRetry(false); claimed.current = null; setRun(value => value + 1); }
      setProgress(result);
    } catch (error) {
      if (!pending.signal.aborted) setError(error instanceof Error ? error.message : "Couldn’t connect. Try again.");
    } finally {
      if (currentRequest.current === pending) currentRequest.current = null;
      if (!pending.signal.aborted) {
        setBusy(false);
        setLoading(false);
        if (action === "begin") { setToken(""); setAttempt(value => value + 1); }
      }
    }
  }, [dob]);

  useEffect(() => {
    if (!config.configured) return;
    let mounted = true;
    queueMicrotask(() => { if (mounted) void update("status"); });
    return () => { mounted = false; currentRequest.current?.abort(); currentRequest.current = null; };
  }, [config.configured, update]);

  const check = useCallback(() => { void update("status"); }, [update]);
  const claim = useCallback((claimToken: string) => {
    if (claimed.current === claimToken) return;
    claimed.current = claimToken;
    void update("claim", { token: claimToken });
  }, [update]);

  function restart() {
    setProgress(initial);
    setError("");
    setRetry(true);
  }

  const showWidget = config.publishableKey && !loading && !retry
    && ["started", "pending", "verification_needed"].includes(progress.status);
  return <div className={`accounts-auth-step ${styles.panel} ${styles.verificationPanel}`} aria-busy={loading || busy}>
    <button className="accounts-step-back" type="button" onClick={onBack}>
      <ArrowLeft size={16} aria-hidden="true" />Back to date of birth
    </button>
    <header className={styles.intro}>
      <h1>Verify your age</h1>
      <p>{progress.status === "approved" ? "You can now choose Google, Discord or email and password."
        : "Kai checks that you’re 18 or older. Use an inbox you can open, then follow the verification link Kai sends you."}</p>
    </header>
    {!config.configured ? <p className={styles.notice} data-error role="status">Age verification is temporarily unavailable. Please try again later.</p>
      : loading ? <p className={styles.stepHint} role="status">Checking for an open verification…</p>
      : progress.status === "ready" ? <div className={styles.actions}>
        <Turnstile onToken={onToken} attempt={attempt} siteKey={config.turnstileSiteKey} />
        <button className="accounts-submit" type="button" disabled={!token || busy} onClick={() => void update("begin", { captchaToken: token })}>
          {busy ? "Opening Kai…" : token ? "Continue with Kai" : "Waiting for the security check…"} {token && <ArrowRight size={16} aria-hidden="true" />}
        </button>
      </div> : null}
    {showWidget && <KidCoreProvider publishableKey={config.publishableKey!} appearance={kaiAppearance} localization={adultLocalization}
      declare={config.reviewOnly ? kaiDeclaration : undefined}
      baseUrl={config.reviewOnly ? "https://kai-api.test.k-id.com/fapi/v1" : "https://kai-api.k-id.com/fapi/v1"}>
      <KidSessionProvider key={run} jurisdiction="IN" age={{ age }} sessionId={progress.sessionId} challengeId={progress.challengeId} onClaim={claim}>
        <KidAgeGate>
          <KidAgeGatePass>
            <KidSessionVerifyAge>
              <KidSessionVerifyAgePending><p className={styles.notice} role="status">Open Kai’s email and finish the age check. Return to this tab and select Check verification.</p></KidSessionVerifyAgePending>
              <KidSessionVerifyAgePass><CheckCompleted onCheck={check} /></KidSessionVerifyAgePass>
              <KidSessionVerifyAgeFail><p className={styles.notice} data-error role="status">Kai couldn’t confirm that you’re 18 or older.</p></KidSessionVerifyAgeFail>
              <KidSessionVerifyAgeError><p className={styles.notice} data-error role="alert">Couldn’t connect to Kai. Try again.</p></KidSessionVerifyAgeError>
            </KidSessionVerifyAge>
          </KidAgeGatePass>
          <KidAgeGatePending><p className={styles.notice} role="status">Check the inbox for the link from Kai.</p></KidAgeGatePending>
          <KidAgeGateFail><p className={styles.notice} data-error role="status">This verification request has closed.</p></KidAgeGateFail>
          <KidAgeGateProhibited><p className={styles.notice} data-error role="status">This verification could not continue. Check your date of birth.</p></KidAgeGateProhibited>
          <KidAgeGateError><p className={styles.notice} data-error role="alert">Couldn’t open Kai. Try again.</p></KidAgeGateError>
        </KidAgeGate>
      </KidSessionProvider>
    </KidCoreProvider>}
    {progress.status === "approved" && <>
      <div className={styles.kaiStatus} role="status"><ShieldCheck size={22} aria-hidden="true" /><strong>Kai confirmed you’re 18 or older.</strong></div>
      <button className="accounts-submit" type="button" onClick={onApproved}>{config.reviewOnly ? "View signup options" : "Continue signup"}</button>
    </>}
    {progress.status === "closed" && <p className={styles.notice} data-error role="status">Kai couldn’t confirm that you’re 18 or older. You can start a new check.</p>}
    {(showWidget || progress.status === "closed" || progress.status === "approved") && <div className={styles.actions}>
      {showWidget && <button className={styles.secondary} type="button" onClick={check} disabled={busy}>{busy ? "Checking…" : "Check verification"}</button>}
      <button className={styles.quiet} type="button" onClick={restart} disabled={busy}>Start a new check</button>
    </div>}
    {error && <p className={styles.notice} data-error role="alert">{error}</p>}
    {progress.status !== "approved" && <p className={styles.followUp}>After Kai confirms your age, return here to choose Google, Discord or email and password.</p>}
    <div className={styles.kaiFooter}>
      <KaiAttribution />
      {config.reviewOnly && <AccountDialog title="Verification help"
        description="This verification runs in Kai’s sandbox. Use an inbox you control and skip identity documents."
        trigger={<button type="button" className={styles.quiet}>Verification help</button>} />}
    </div>
  </div>;
}
