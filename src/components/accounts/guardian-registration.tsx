"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ClipboardText, LockKey, ShieldCheck } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Turnstile } from "./turnstile";
import { Button } from "@/components/ui/button";
import { BirthdatePicker } from "./birthdate-picker";
import { registrationDate, under18AtRegistration, validBirthdate } from "@/lib/accounts/profile";
import { clearKaiProgress, readKaiProgress, saveKaiProgress } from "@/lib/accounts/kai-progress";
import styles from "./guardian-registration.module.css";

type Age = "adult" | "teen";
type Stage = "pending" | "review" | "approved" | "used" | "closed";
type ReviewReply = { status?: Stage | null; reference?: string | null; invite?: string; withdrawal?: string; error?: string;
  stage?: "pending" | "manual" | "verified"; redirect?: string };

async function reviewRequest(input: object, signal?: AbortSignal): Promise<ReviewReply> {
  const timeout = AbortSignal.timeout(15_000);
  const response = await fetch("/auth/guardian/action", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  }).catch(() => { throw new Error("Couldn’t reach signup. Check your connection and try again."); });
  const result: ReviewReply = await response.json();
  if (!response.ok) throw new Error(result.error || "We couldn’t load your request. Try again.");
  return result;
}

function Intro({ title, children, focus = false }: { title: string; children?: ReactNode; focus?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (focus) heading.current?.focus({ preventScroll: true }); }, [focus, title]);
  return <header className={styles.intro}>
    <h1 ref={heading} tabIndex={-1}>{title}</h1>
    {children && <p>{children}</p>}
  </header>;
}

function CopyField({ label, value }: { label: string; value: string }) {
  const id = useId(), input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  async function copy() {
    try { await navigator.clipboard.writeText(value); setMessage("Copied."); }
    catch { input.current?.focus(); input.current?.select(); setMessage("Selected. Copy it from the field."); }
  }

  return <div className={styles.copyField}>
    <label htmlFor={id}>{label}</label>
    <div className={styles.copyRow}>
      <input id={id} ref={input} value={value} readOnly spellCheck={false} onFocus={event => event.target.select()} />
      <button type="button" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`}><ClipboardText size={17} aria-hidden="true" />Copy</button>
    </div>
    {message && <p className={styles.copyStatus} role="status">{message}</p>}
  </div>;
}

function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div className={styles.notice} data-error={error || undefined} role={error ? "alert" : "status"}>
    {!error && <ShieldCheck size={18} aria-hidden="true" />}<p>{children}</p>
  </div>;
}

function SupportLink({ reference, adult = false }: { reference: string; adult?: boolean }) {
  const subject = adult ? "Age verification" : "Guardian verification";
  return <a className={styles.secondary} href={`mailto:help@infirals.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Review reference: ${reference}`)}`}>
    Contact verification support <ArrowRight size={16} aria-hidden="true" />
  </a>;
}

const kaiSignupPath = "/auth/guardian/kai-preview";

export function GuardianSignupChoice({ onChoose, onLogin, onBackToAgeOptions, legacy = false, initialStep = null, teenSignup = false, liveKaiGuardian = false, adultKaiCheck = false }: {
  onChoose?: (age: Age, verified: boolean, dob?: string) => void; onLogin?: () => void; legacy?: boolean; initialStep?: Age | null; teenSignup?: boolean;
  liveKaiGuardian?: boolean;
  adultKaiCheck?: boolean;
  onBackToAgeOptions?: () => void;
}) {
  const router = useRouter();
  const kaiSignup = teenSignup && !legacy;
  const kaiHref = liveKaiGuardian ? "/auth/guardian/kai" : kaiSignupPath;
  const startingAge = legacy ? "teen" : kaiSignup && initialStep === "teen" ? null : initialStep;
  const restoreStatus = startingAge === "adult" || (startingAge === "teen" && teenSignup && !kaiSignup);
  const [age, setAge] = useState<Age | null>(startingAge);
  const [status, setStatus] = useState<Stage | null>(null);
  const [link, setLink] = useState("");
  const [reference, setReference] = useState("");
  const [working, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(restoreStatus);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [dob, setDob] = useState("");
  const [dateError, setDateError] = useState("");
  const adult = age === "adult";
  const busy = working || restoring;
  const canStart = !restoring && (!status || status === "closed" || (!adult && status === "pending" && !link));
  const canCancel = status === "review" || status === "pending";

  useEffect(() => {
    if (!restoreStatus) return;
    const controller = new AbortController();
    void reviewRequest({ action: "status", kind: startingAge === "adult" ? "adult" : "guardian", legacy }, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setStatus(result.status ?? null);
        setReference(result.reference ?? "");
      }).catch(() => {
        if (!controller.signal.aborted) setError("Couldn’t check the request. Try again.");
      }).finally(() => {
        if (!controller.signal.aborted) setRestoring(false);
      });
    return () => controller.abort();
  }, [legacy, restoreStatus, startingAge]);

  async function run(action: "start" | "status" | "cancel", selection: Age) {
    setBusy(true);
    setError("");
    try {
      const result = await reviewRequest({ action, kind: selection === "adult" ? "adult" : "guardian", legacy,
        ...(action === "start" && { accepted, captchaToken }) });
      setStatus(result.status ?? null);
      setReference(result.reference ?? "");
      if (result.invite) setLink(`${location.origin}/auth/guardian#invite=${result.invite}`);
      if (action === "cancel" || !result.status) setLink("");
      if (!legacy && result.status === "approved") onChoose?.(selection, true);
      if (legacy && result.status === "used") router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : "We couldn’t load your request. Try again."); }
    finally {
      setBusy(false);
      if (action === "start") { setCaptchaToken(""); setAttempt(value => value + 1); }
    }
  }

  function select(value: Age | null) {
    setAge(value);
    setStatus(null);
    setLink("");
    setReference("");
    setError("");
    setAccepted(false);
    setCaptchaToken("");
    setDateError("");
    if (!value) setDob("");
    if (!value) onBackToAgeOptions?.();
    if (value === "adult" || (value === "teen" && teenSignup)) void run("status", value);
  }

  function submitBirthdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const today = registrationDate();
    if (!validBirthdate(dob, today)) {
      setDateError("Enter your date of birth to continue.");
      return;
    }
    if (!under18AtRegistration(dob, today)) {
      onChoose?.("adult", false, dob);
      return;
    }
    if (!kaiSignup) {
      select("teen");
      return;
    }
    const years = Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - Number(today.slice(5) < dob.slice(5));
    if (readKaiProgress().age !== years) clearKaiProgress();
    saveKaiProgress({ age: years });
    setDob("");
    router.push(kaiHref);
  }

  return <div className={age ? styles.panel : `accounts-auth-step ${styles.panel} ${styles.verificationPanel}`} aria-busy={busy}>
    {!age ? <>
      <Intro title="What’s your date of birth?">Enter your birthday to find the right signup steps for your age.</Intro>
      <form className={styles.birthdateCard} noValidate onSubmit={submitBirthdate}>
        <label htmlFor="signup-dob">Date of birth</label>
        <BirthdatePicker id="signup-dob" directEntry value={dob} max={registrationDate()} disabled={busy}
          invalid={Boolean(dateError)} describedBy="signup-dob-hint" onChange={value => { setDob(value); setDateError(""); }} />
        <p id="signup-dob-hint" className={dateError ? styles.emailError : styles.birthdateHint} role={dateError ? "alert" : undefined}>
          {dateError || "Your date of birth stays private."}
        </p>
        <Button className="accounts-submit" type="submit">Continue <ArrowRight size={16} aria-hidden="true" /></Button>
      </form>
      <dl className={styles.ageRoutes} aria-label="Signup by age">
        <div><dt>18 or older</dt><dd>{adultKaiCheck ? "Verify your own age with Kai, then choose how to sign up." : "Continue to the signup options."}</dd></div>
        <div><dt>Under 18</dt><dd>{teenSignup ? "A parent or legal guardian approves the email you’ll use for your private account." : "Signup is paused. You can still browse news, guides and esports."}</dd></div>
      </dl>
    </> : age === "teen" && !teenSignup ? <>
      {!legacy && <button type="button" className="accounts-step-back" onClick={() => select(null)}><ArrowLeft size={16} aria-hidden="true" />Back to date of birth</button>}
      <Intro title={legacy ? "Account access paused" : "Under-18 signup is paused"} focus>
        You can still read INFIRALS news and guides and browse esports without an account.
      </Intro>
      <Link href="/news" className={styles.secondary}>Browse news <ArrowRight size={16} aria-hidden="true" /></Link>
    </> : <>
      {!legacy && <button type="button" className="accounts-step-back" disabled={busy} onClick={() => select(null)}><ArrowLeft size={16} aria-hidden="true" />Back to date of birth</button>}
      <Intro title={adult ? "Verify your age" : "Ask a parent or guardian"} focus>
        {adult ? "Your signup needs an age review. Use this browser to request it and check the result." : "Share a link with your parent or legal guardian. Return to this browser after their review."}
      </Intro>
      {restoring && <p className={styles.stepHint} role="status">Checking your request…</p>}
      {link && status === "pending" && <CopyField key={link} label="Approval link" value={link} />}
      {status === "pending" && <Notice>Waiting for your parent or guardian to submit permission.</Notice>}
      {status === "review" && <Notice>{adult ? "Age verification is pending. Use your reference to arrange a review." : "Permission submitted. We’ll unlock signup after we verify your parent or guardian."}</Notice>}
      {status === "used" && <Notice>{legacy ? "Guardian approval recorded." : "This approval was used. Log in or finish verifying the email you registered."}</Notice>}
      {status === "closed" && <Notice>This request is closed. You can start a new one.</Notice>}
      {!legacy && status === "approved" && <button type="button" className="accounts-submit" onClick={() => onChoose?.(age, true)}>Continue signup</button>}
      {reference && status === "review" && <>
        <CopyField key={reference} label="Review reference" value={reference} />
        <SupportLink reference={reference} adult />
      </>}
      {error && <Notice error>{error}</Notice>}
      <div className={styles.actions}>
        {canStart && <>
          {adult && <label className={styles.check}>
            <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />
            <span>I agree to an age check. Read <Link href="/privacy#guardian-signup">how we handle verification</Link>.</span>
          </label>}
          <Turnstile onToken={setCaptchaToken} attempt={attempt} />
          <button className="accounts-submit" type="button" onClick={() => void run("start", age)} disabled={busy || !captchaToken || (adult && !accepted)}>
            {adult ? "Request age verification" : "Create an approval link"}
          </button>
        </>}
        {!restoring && status !== "approved" && (legacy || adult || status === "pending" || status === "review" || error) &&
          <button className={canStart ? styles.secondary : "accounts-submit"} type="button" onClick={() => void run("status", age)} disabled={busy}>{busy ? "Checking…" : "Check approval"}</button>}
        {canCancel && <button className={styles.quiet} type="button" disabled={busy} onClick={() => void run("cancel", age)}>Cancel this request</button>}
      </div>
      {!adult && <p className={styles.footnote}><LockKey size={15} aria-hidden="true" />Your account details stay off this request. Approved teen accounts are private.</p>}
    </>}
    {onLogin && <p className={styles.signin}>Already have an account? <button type="button" onClick={onLogin} disabled={busy}>Log in</button></p>}
  </div>;
}

export function GuardianApprovalForm({ withdraw, reference, online }: { withdraw: boolean; reference: string; online: boolean }) {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(Boolean(reference && !withdraw));
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<ReviewReply | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (!reference || withdraw) return;
    let mounted = true;
    void reviewRequest({ action: "parent_status", reference }).then(result => {
      if (mounted) setReceipt(result);
    }).catch((failure: Error) => {
      if (mounted) setError(failure.message);
    }).finally(() => { if (mounted) setBusy(false); });
    return () => { mounted = false; };
  }, [reference, withdraw]);

  async function startCheck(caseRef: string) {
    const result = await reviewRequest({ action: "parent_verify", reference: caseRef });
    setReceipt(result);
    if (result.redirect) window.location.assign(result.redirect);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fragment = new URLSearchParams(location.hash.slice(1));
    setBusy(true);
    setError("");
    try {
      if (withdraw) {
        await reviewRequest({ action: "withdraw", confirmed: accepted, token: fragment.get("key") });
        setClosed(true);
        history.replaceState(null, "", location.pathname + location.search);
      } else {
        const result = await reviewRequest({ action: "consent", accepted, token: fragment.get("invite") });
        if (!result.reference || !result.withdrawal) throw new Error("We couldn’t read your receipt. Contact support for help.");
        setReceipt(result);
        history.replaceState(null, "", `${location.pathname}?review=${encodeURIComponent(result.reference)}`);
        if (result.stage === "pending") await startCheck(result.reference);
      }
    } catch (error) { setError(error instanceof Error ? error.message : "We couldn’t save your request. Try again."); }
    finally { setBusy(false); }
  }

  async function resume(caseRef: string, finish = false) {
    setBusy(true);
    setError("");
    try {
      if (finish) setReceipt(await reviewRequest({ action: "parent_finish", reference: caseRef }));
      else await startCheck(caseRef);
    } catch (error) { setError(error instanceof Error ? error.message : "Verification couldn’t continue. Try again."); }
    finally { setBusy(false); }
  }

  const approved = receipt?.status === "approved";
  const stage = receipt?.stage;
  const caseRef = receipt?.reference;
  return <div className={styles.panel} aria-busy={busy}>
    {receipt && caseRef ? <>
      <Intro title={approved ? "Signup approved" : stage === "verified" ? "Approve their signup" : stage === "pending" ? "Verify your details" : "Permission submitted"} focus>
        {approved ? "The teen can return to their signup browser and finish with the email you confirmed."
          : stage === "verified" ? "The check is complete. Confirm that the teen can create a private account with the email you verified."
          : stage === "pending" ? "Complete verification to confirm your age, identity and relationship to the teen."
          : "Support can help finish this check. Your permission is pending until verification is complete."}
      </Intro>
      {error && <Notice error>{error}</Notice>}
      {stage === "pending" && <button className="accounts-submit" type="button" disabled={busy}
        onClick={() => void resume(caseRef)}>{busy ? "Connecting…" : "Continue to verification"}</button>}
      {stage === "verified" && <button className="accounts-submit" type="button" disabled={busy}
        onClick={() => void resume(caseRef, true)}>{busy ? "Approving…" : "Approve signup"}</button>}
      {stage === "manual" && <>
        <CopyField label="Review reference" value={caseRef} />
        <SupportLink reference={caseRef} />
        <p className={styles.footnote}>Keep identity documents out of email.</p>
      </>}
      {(approved || stage === "manual") && receipt.withdrawal && <div className={styles.receipt}>
        <CopyField label="Withdrawal link" value={`${location.origin}/auth/guardian?view=withdraw#key=${receipt.withdrawal}`} />
        <p className={styles.footnote}><LockKey size={15} aria-hidden="true" />Save this link privately. It is shown only here.</p>
      </div>}
    </> : closed ? <>
      <Intro title="Permission withdrawn" focus>Signup or account access under this approval is closed.</Intro>
      <Link className={styles.secondary} href="/privacy#guardian-signup">Read about account data <ArrowRight size={16} aria-hidden="true" /></Link>
    </> : reference && !withdraw ? <>
      <Intro title={busy ? "Checking verification" : "Verification unavailable"}>{busy ? "This usually takes a moment." : "Open the original parent link or contact support for help."}</Intro>
      {error && <Notice error>{error}</Notice>}
    </> : <>
      <Intro title={withdraw ? "Withdraw permission" : "Parent or guardian permission"}>
        {withdraw ? "Close this approval and end access to any account created with it." : "Give permission for a teen to create a private INFIRALS account after we verify you."}
      </Intro>
      {!withdraw && <Notice>{online ? "Have the teen’s signup email ready. Their account will be private, with marketing emails off." : "Teen accounts are private. Public profiles and marketing are off."}</Notice>}
      <form className={styles.actions} onSubmit={submit}>
        <label className={styles.check}>
          <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} required />
          <span>{withdraw ? "I want to withdraw this permission." : "I’m the parent or legal guardian. I give permission for this private account once my details are verified."}</span>
        </label>
        {error && <Notice error>{error}</Notice>}
        <button className="accounts-submit" type="submit" disabled={!accepted || busy}>{busy ? "Saving…" : withdraw ? "Withdraw permission" : online ? "Continue to verification" : "Submit permission for review"}</button>
      </form>
      <Link className={styles.quiet} href="/privacy#guardian-signup">How we handle verification and account data</Link>
    </>}
  </div>;
}
