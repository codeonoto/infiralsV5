"use client";

import {
  KidAgeGate, KidAgeGateError, KidAgeGateFail, KidAgeGatePass, KidAgeGatePending, KidAgeGateProhibited,
  KidAskAnAdult, KidCoreProvider, KidSessionProvider, KidVerifyAge,
  useKidAgeGate, type Appearance, type KidDeclare, type KidLocalization,
} from "@k-id/core-react";
import { ArrowLeft, ArrowRight, CheckCircle, EnvelopeSimple, Info, ShieldCheck } from "@phosphor-icons/react";
import { clearKaiProgress, readKaiProgress, saveKaiProgress, type KaiProgress } from "@/lib/accounts/kai-progress";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AccountDialog } from "./account-dialog";
import styles from "./guardian-registration.module.css";

const sandboxUrl = "https://kai-api.test.k-id.com/fapi/v1";
const liveUrl = "https://kai-api.k-id.com/fapi/v1";
const signupPath = "/auth?view=signup";
export const kaiDeclaration: KidDeclare = {
  permissions: [],
  privacyPolicyUrl: "https://infirals.in/privacy",
  termsOfServiceUrl: "https://infirals.in/terms",
  iconUrl: "https://infirals.in/assets/brand/infirals-icon.png",
  supportEmail: "help@infirals.in",
};

export const kaiAppearance: Appearance = {
  variables: {
    colorPrimary: "var(--auth-primary)", colorOnPrimary: "var(--auth-on-primary)",
    colorText: "var(--review-ink)", colorTextMuted: "var(--review-muted)",
    colorSurface: "var(--auth-paper)", colorSurfaceMuted: "var(--review-surface)",
    colorBorder: "var(--review-line)", colorDanger: "var(--review-error)",
    fontFamily: "Arial, Helvetica, sans-serif", radius: "12px",
  },
  elements: { card: styles.kaiForm, button: `accounts-submit ${styles.kaiSubmit}`, input: styles.kaiInput },
};

const localization: KidLocalization = {
  askAnAdult: {
    title: "Parent or guardian’s email",
    description: "Use an inbox your parent can open. Kai will send the first link there.",
    emailPlaceholder: "",
    submit: "Send approval request",
    submitting: "Sending request…",
  },
};

const serverStates = new Set(["pending", "approved", "session", "closed", "confirmation_sent", "review_needed", "used"]);
type ServerStatus = "pending" | "approved" | "session" | "closed" | "confirmation_sent" | "review_needed" | "used";
function KaiHeader({ title, children, focus = false }: { title: string; children: ReactNode; focus?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) heading.current?.focus({ preventScroll: true });
  }, [focus, title]);
  return <header className={styles.intro}>
    <h1 ref={heading} tabIndex={-1}>{title}</h1>
    <p>{children}</p>
  </header>;
}

export function KaiAttribution() {
  return <aside className={styles.kaiAttribution} aria-label="Verification provider">
    <div className={styles.kaiWordmark}>
      <Image src="/assets/brand/kai-wordmark.svg" width={90} height={58} alt="" unoptimized />
    </div>
    <div>
      <strong>Verification by Kai</strong>
      <p><a href="https://k-id.com/privacy-policy" target="_blank" rel="noreferrer">Read k-ID’s privacy policy</a></p>
    </div>
  </aside>;
}

function KaiCheck({
  serverStatus, serverMessage, checking, live, onCheck, onReset,
}: {
  serverStatus: ServerStatus | null;
  serverMessage: string;
  checking: boolean;
  live: boolean;
  onCheck: (challengeId: string | null, requestSent: boolean) => void;
  onReset: () => void;
}) {
  const { challengeId, challengeKind, status } = useKidAgeGate();
  const needsParent = challengeKind === "parentalConsent";
  const parentConfirmed = needsParent && serverStatus === "approved";
  const requestClosed = serverStatus === "closed";
  const requestOut = status === "pending" || status === "pass";
  const canCheck = (needsParent || (live && requestOut)) && !parentConfirmed && !requestClosed && (status === "running" || requestOut);
  const canRestart = requestOut || status === "fail" || status === "error" || status === "prohibited";
  const awaitingEmail = serverStatus === "confirmation_sent";
  const needsHelp = serverStatus === "review_needed";
  const heading = awaitingEmail ? "Confirm your signup email" : requestClosed ? "Request closed"
    : needsHelp ? "Approval needs a review" : needsParent ? "Parent approval" : "Check your age";

  return <>
    <KaiHeader title={heading} focus>
      {awaitingEmail ? "Your parent has finished the Kai check. INFIRALS has emailed them a second link."
        : requestClosed ? "This request was declined or expired. Start again if you need a new request."
        : needsHelp ? "INFIRALS needs more information before you can sign up."
        : needsParent
        ? "Ask a parent or legal guardian to approve your private INFIRALS account."
        : "Kai uses your age to check if you need a parent’s permission."}
    </KaiHeader>
    {status === "running" && !challengeKind && !needsHelp && !requestClosed && !awaitingEmail && <p className={styles.kaiLoading} role="status">
      Checking your age…
    </p>}
    {awaitingEmail ? <p className={styles.kaiStatusText} role="status">Ask your parent to open the INFIRALS email and enter the email you’ll use for signup. Once they approve it, select Check approval below.</p>
      : needsHelp ? <a className={styles.secondary} href="mailto:help@infirals.in">Email verification support</a>
      : requestClosed ? null : status === "running" ? <>
      <KidAskAnAdult />
      <KidVerifyAge />
    </> : <KidAgeGate>
      <KidAgeGatePending>
        <div className={styles.kaiStatus} role="status">
          {parentConfirmed ? <CheckCircle size={22} aria-hidden="true" />
            : <EnvelopeSimple size={22} aria-hidden="true" />}
          <div>
            <strong>{parentConfirmed ? "Kai confirmed parent approval" : needsParent ? "Ask your parent to check their inbox" : "Check your inbox"}</strong>
            <p>{parentConfirmed ? "This local test stops at Kai’s result. You can preview the parent’s INFIRALS form below."
              : needsParent ? "Kai sent your parent or guardian a link. Ask them to open it and follow the steps."
              : "Kai sent an email with a link to continue verification."}</p>
          </div>
        </div>
      </KidAgeGatePending>
      <KidAgeGatePass>
        <div className={styles.kaiStatus} role="status">
          <ShieldCheck size={22} aria-hidden="true" />
          <div>
            <strong>{parentConfirmed ? "Kai confirmed parent approval" : "Kai completed its check"}</strong>
            <p>{parentConfirmed ? "This local test stops at Kai’s result. You can preview the parent’s INFIRALS form below." : canCheck ? "Select Check approval to see the result for this signup." : "This Kai check is complete."}</p>
          </div>
        </div>
      </KidAgeGatePass>
      <KidAgeGateFail><p className={styles.notice} data-error role="status">The request was declined or expired.</p></KidAgeGateFail>
      <KidAgeGateProhibited><p className={styles.notice} role="status">You can’t continue with this date of birth.</p></KidAgeGateProhibited>
      <KidAgeGateError><p className={styles.notice} data-error role="alert">We couldn’t connect to Kai. Try again in a moment.</p></KidAgeGateError>
    </KidAgeGate>}
    {serverMessage && <p className={styles.notice} role="status">{serverMessage}</p>}
    {(canCheck || awaitingEmail) && <button className={requestOut || awaitingEmail ? "accounts-submit" : styles.secondary} type="button" disabled={checking} onClick={() => onCheck(challengeId, requestOut)}>
      {checking ? "Checking…" : status === "running" && !awaitingEmail ? "Already sent a request? Check approval" : "Check approval"}
    </button>}
    {(canRestart || requestClosed) && !awaitingEmail && <button className={styles.quiet} type="button" disabled={checking} onClick={onReset}>
      {requestOut && !requestClosed ? "Start over" : "Try again"}
    </button>}
    {needsParent && !requestClosed && !needsHelp && !parentConfirmed && !awaitingEmail && <AccountDialog
      title="How parent approval works"
      trigger={<button type="button" className={styles.approvalHelp}><Info size={17} aria-hidden="true" />How parent approval works</button>}>
      <ol className={styles.approvalGuide}>
        <li><strong>Your parent opens Kai’s email</strong><p>They follow the link to verify and review your request.</p></li>
        <li><strong>You check approval in this tab</strong><p>Once Kai confirms, checking here tells INFIRALS to send your parent a second email.</p></li>
        <li><strong>Your parent confirms your signup email</strong><p>Then check here again and sign up with that address using Google, Discord or a password.</p></li>
      </ol>
    </AccountDialog>}
  </>;
}

export function KaiPreview({ publishableKey, serverCheck, canResume = false, live = false }: {
  publishableKey?: string; serverCheck: boolean; canResume?: boolean; live?: boolean;
}) {
  const router = useRouter();
  const [run, setRun] = useState(0);
  const [resume, setResume] = useState<KaiProgress | null>(null);
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const [serverMessage, setServerMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const claimStarted = useRef(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const progress = readKaiProgress();
      if (progress.age === undefined && !progress.challengeId && !canResume) {
        router.replace(signupPath);
        return;
      }
      setResume(progress);
    });
    return () => cancelAnimationFrame(frame);
  }, [canResume, router]);

  function reset() {
    const age = resume?.age ?? readKaiProgress().age;
    clearKaiProgress();
    if (age === undefined) {
      router.replace(signupPath);
      return;
    }
    saveKaiProgress({ age });
    claimStarted.current = false;
    setServerStatus(null);
    setServerMessage("");
    setResume({ age });
    setRun(value => value + 1);
  }

  const checkServer = useCallback(async (action: "claim" | "status", value?: string, requestSent = false) => {
    if (!serverCheck) {
      setServerMessage("Approval checks are unavailable in this preview.");
      return;
    }
    if (action === "status" && !value && !live) {
      setServerMessage("Send a parent request to check its approval.");
      return;
    }
    setChecking(true);
    setServerMessage("");
    try {
      const reply = await fetch(live ? "/auth/guardian/kai/result" : "/auth/guardian/kai-preview/result", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "claim" ? { action, token: value } : { action, challengeId: value }),
        signal: AbortSignal.timeout(live ? 30_000 : 12_000),
      });
      const result = await reply.json();
      if (action === "status" && reply.status === 404) {
        setServerMessage("We couldn’t find a request in this browser. Open the signup tab where you sent it, or send a new request here.");
        return;
      }
      if (!reply.ok || !serverStates.has(result.status)) throw new Error("Kai status unavailable");
      setServerStatus(result.status);
      if (action === "status" && result.status === "pending") {
        setServerMessage(requestSent ? "Approval is still pending. Ask your parent or guardian to check their email."
          : "Send a parent request to check its approval.");
      }
    } catch {
      setServerMessage("We couldn’t confirm the latest status. Try again in a moment.");
    } finally {
      setChecking(false);
    }
  }, [serverCheck, live]);

  const claim = useCallback((token: string) => {
    if (claimStarted.current) return;
    claimStarted.current = true;
    void checkServer("claim", token);
  }, [checkServer]);

  const providerProgress = resume && (resume.age !== undefined || resume.challengeId);
  return <div className={`accounts-auth-step ${styles.panel} ${styles.verificationPanel}`}>
    <Link className="accounts-step-back" href={signupPath}><ArrowLeft size={16} aria-hidden="true" />Back to date of birth</Link>
    {live && (serverStatus === "approved" || serverStatus === "used") ? <>
      <KaiHeader title={serverStatus === "approved" ? "Signup email approved" : "Signup already started"}>
        {serverStatus === "approved" ? "Use the email your parent or guardian confirmed." : "Log in with the email your parent or guardian confirmed."}
      </KaiHeader>
      <Link className="accounts-submit" href={serverStatus === "approved" ? `${signupPath}&guardian=continue` : "/auth"}>
        {serverStatus === "approved" ? "Continue signup" : "Log in"} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </> : !resume ? <p className={styles.kaiLoading} role="status">Opening signup…</p>
      : providerProgress && publishableKey ? <KidCoreProvider publishableKey={publishableKey} baseUrl={live ? liveUrl : sandboxUrl}
      appearance={kaiAppearance} localization={localization} declare={live ? undefined : kaiDeclaration}>
      <KidSessionProvider key={run} jurisdiction="IN" age={resume.age !== undefined ? { age: resume.age } : undefined}
        challengeId={resume.challengeId} onChallenge={challengeId => saveKaiProgress({ challengeId })}
        onClaim={serverCheck ? claim : undefined}>
        <KaiCheck serverStatus={serverStatus} serverMessage={serverMessage} checking={checking} live={live}
          onCheck={(challengeId, requestSent) => void checkServer("status", challengeId ?? resume.challengeId, requestSent || Boolean(resume.challengeId))} onReset={reset} />
      </KidSessionProvider>
    </KidCoreProvider> : canResume ? <>
      <KaiHeader title="Check parent approval" focus>
        {serverStatus === "confirmation_sent" ? "Ask your parent to confirm your signup email using the link INFIRALS sent. Then check approval again."
          : serverStatus === "closed" ? "Your request is closed. Return to signup to start again."
          : serverStatus === "review_needed" ? "We need more information to confirm this request. Contact help@infirals.in for help."
          : "If you already sent a request, you can check it in this browser."}
      </KaiHeader>
      {serverMessage && <p className={styles.notice} role="status">{serverMessage}</p>}
      {serverStatus !== "closed" && <button className="accounts-submit" type="button" disabled={checking} onClick={() => void checkServer("status", undefined, true)}>
        {checking ? "Checking…" : "Check approval"}
      </button>}
    </> : <p className={styles.notice} data-error role="status">Verification is temporarily unavailable. Try again later.</p>}
    <footer className={styles.kaiFooter}>
      <KaiAttribution />
      {!live && <Link className={styles.quiet} href="/auth/guardian/kai-confirm?preview=1">Preview the parent confirmation form</Link>}
      <Link className={styles.quiet} href="/privacy#guardian-signup">INFIRALS privacy and parent approval</Link>
    </footer>
  </div>;
}
