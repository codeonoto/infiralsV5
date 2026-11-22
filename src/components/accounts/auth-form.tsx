"use client";
import { LeverSwitch } from "@/components/ui/lever-switch";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeftIcon, EyeIcon, EyeSlashIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { GoogleColorLogoIcon, DiscordLogoIcon } from "@/components/brand-icons";
import { LegalPolicyDialog } from "./legal-policy-dialog";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizeUsername, registrationDate, under18AtRegistration, validBirthdate, validUsername, ACCOUNT_TERMS_VERSION } from "@/lib/accounts/profile";
import { Turnstile } from "./turnstile";
import { AuthFadeText } from "./auth-fade-text";
import { AuthMethodSwitch } from "@/components/ui/auth-method-switch";
import { notify } from "@/components/ui/site-toaster";
import { authSubmissionErrors } from "@/lib/accounts/field-validation";
import { authDraftKey, readAuthDraft, serializeAuthDraft, setAuthView, type AuthMode, type AuthVerification } from "@/lib/accounts/auth-view";
import { accountCompletionPath, profileReturnPath } from "@/lib/accounts/return-path";
import { GuardianSignupChoice } from "./guardian-registration";
import { KaiAdultVerification, type KaiAdultView } from "./kai-adult-verification";
import { AccountDialog } from "./account-dialog";
import guardianStyles from "./guardian-registration.module.css";

type Mode = AuthMode;
type Verification = AuthVerification;
type SignupProvider = "google" | "discord";
const titles = ["Welcome back", "Create an account", "Reset password", "Check your email", "New password", "Sign in with a code"];

export function AuthForm({ initialMode = "login", onModeChange, accountRequired = false, oauthReady = false, guardedSignup = false, teenSignup = false, adultKai, liveKaiGuardian = false, initialTeenApproval = false }: {
  initialMode?: Mode; onModeChange?: (mode: Mode, apply: () => void) => void; guardedSignup?: boolean; teenSignup?: boolean; adultKai?: KaiAdultView;
  liveKaiGuardian?: boolean; initialTeenApproval?: boolean; accountRequired?: boolean; oauthReady?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [restored, setRestored] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [signupAge, setSignupAge] = useState<"adult" | "teen" | null>(initialTeenApproval ? "teen" : null);
  const [signupDob, setSignupDob] = useState("");
  const [reviewStep, setReviewStep] = useState<"adult" | "teen" | null>(null);
  const [guardianRequestPending, setGuardianRequestPending] = useState(false);
  const [ageVerified, setAgeVerified] = useState(initialTeenApproval);
  const [adultKaiPassed, setAdultKaiPassed] = useState(false);
  const [terms, setTerms] = useState(false);
  const [code, setCode] = useState("");
  const codeInput = useRef<HTMLInputElement>(null);
  const recoveryHeading = useRef<HTMLHeadingElement>(null);
  const [verification, setVerification] = useState<Verification | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [resendingSignupCode, setResendingSignupCode] = useState(false);
  const setMessage = useCallback((description: string) => {
    if (description) notify.info(description, { id: "auth-feedback" });
    else notify.dismiss("auth-feedback");
  }, []);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const setError = useCallback((description: string) => {
    if (description) notify.error(description, { id: "auth-error" });
    else notify.dismiss("auth-error");
  }, []);

  const fieldAccessibility = (name: string) => ({ "aria-invalid": Boolean(fieldErrors[name]) });
  const [cooldown, setCooldown] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [missingAccount, setMissingAccount] = useState(accountRequired);
  const [openingProvider, setOpeningProvider] = useState<SignupProvider | null>(null);
  useEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (!event.persisted || !openingProvider) return;
      setOpeningProvider(null);
      setBusy(false);
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [openingProvider]);
  useEffect(() => {
    if (!cooldown) return;
    function tick() {
      const remaining = Math.max(0, Math.ceil((cooldown - Date.now()) / 1000));
      setCooldownSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    }
    const timer = window.setInterval(tick, 250);
    const frame = window.requestAnimationFrame(tick);
    return () => { window.cancelAnimationFrame(frame); window.clearInterval(timer); };
  }, [cooldown]);
  useEffect(() => {
    let active = true;
    void (async () => {
      let draft = null;
      try { draft = readAuthDraft(sessionStorage.getItem(authDraftKey), initialMode); } catch { /* Storage can be unavailable. The URL still restores the screen. */ }
      // Restoring the password-change UI requires an authenticated session.
      let recoveringSession = false;
      if (draft?.recovering) {
        try { const { data, error } = await createClient().auth.getUser(); recoveringSession = !error && Boolean(data.user); } catch {}
      }
      if (!active) return;
      if (draft) {
        setEmail(initialTeenApproval ? "" : draft.email); setUsername(draft.username); setMarketing(!initialTeenApproval && draft.marketing);
        setTerms(!initialTeenApproval && draft.terms); setVerification(initialTeenApproval ? null : draft.verification);
        setRecovering(recoveringSession); setCooldown(draft.cooldown);
        if (guardedSignup && !initialTeenApproval) {
          const today = registrationDate();
          const dob = draft.adultBirthdate;
          const hasAdultBirthdate = dob && validBirthdate(dob, today) && !under18AtRegistration(dob, today);
          if (hasAdultBirthdate) setSignupDob(dob);
          if (draft.signupReview) setReviewStep(draft.signupReview);
          else if (hasAdultBirthdate) setSignupAge("adult");
          setGuardianRequestPending(Boolean(hasAdultBirthdate && draft.guardianRequestPending));
        }
      }
      setRestored(true);
    })();
    return () => { active = false; };
  }, [initialMode, guardedSignup, initialTeenApproval]);
  useEffect(() => {
    if (!restored) return;
    try { sessionStorage.setItem(authDraftKey, serializeAuthDraft({ mode, email, username, marketing, terms, verification, recovering, cooldown,
      adultSignupMethod: mode === "signup" && signupDob ? "email" : undefined,
      adultBirthdate: mode === "signup" && signupDob ? signupDob : undefined,
      signupReview: mode === "signup" ? reviewStep ?? undefined : undefined,
      guardianRequestPending: mode === "signup" && guardianRequestPending ? true : undefined,
    })); } catch {}
  }, [restored, mode, email, username, marketing, terms, verification, recovering, cooldown, signupDob, reviewStep, guardianRequestPending]);
  const onToken = useCallback((value: string) => setToken(value), []);
  const locked = busy || sending || !restored;
  useEffect(() => { if (verification && !locked) codeInput.current?.focus(); }, [verification, locked]);
  useEffect(() => { if (guardianRequestPending) recoveryHeading.current?.focus({ preventScroll: true }); }, [guardianRequestPending]);
  const signup = mode === "signup";
  const reviewedSignup = guardedSignup && signup && !verification;
  const reviewOnlySignup = reviewedSignup && adultKai?.reviewOnly;
  const asksUsername = signup && !guardedSignup;
  const codeMode = mode === "otp" || mode === "reset" || Boolean(verification);
  const showSocial = !verification && !recovering && mode !== "reset";
  const title = recovering ? titles[4] : verification ? titles[3] : signup ? titles[1] : mode === "reset" ? titles[2] : mode === "otp" ? titles[5] : titles[0];
  const needsPassword = !codeMode || recovering;
  const needsSecurityCheck = (!verification && !recovering) || resendingSignupCode;
  function startAgeStep(step: "adult" | "teen") {
    setReviewStep(step);
    setSignupAge(null);
    if (step === "teen") setSignupDob("");
    setGuardianRequestPending(false);
    setToken("");
    setAttempt(value => value + 1);
  }
  function backToAgeOptions() {
    setAdultKaiPassed(false);
    setSignupAge(null);
    setSignupDob("");
    setReviewStep(null);
    setGuardianRequestPending(false);
    setFieldErrors({});
    setError("");
    setToken("");
  }
  function changeMode(next: Mode) {
    if (next === mode) return;
    const apply = () => { setMode(next); setSignupDob(""); setSignupAge(null); setReviewStep(null); setGuardianRequestPending(false); setAgeVerified(false); setAdultKaiPassed(false); setVerification(null); setResendingSignupCode(false); setRecovering(false); setCode(""); setPassword(""); setShowPassword(false); setError(""); setFieldErrors({}); notify.dismiss("auth-validation"); setMessage(""); setToken(""); setAttempt(value => value + 1); };
    if (onModeChange) onModeChange(next, apply); else { setAuthView(next); apply(); }
  }
  function changeVerificationEmail() {
    setVerification(null);
    setResendingSignupCode(false);
    setToken("");
    setCode("");
    setFieldErrors({});
    setError("");
    setMessage("");
    document.getElementById("account-email")?.focus();
  }
  async function backToLogin() {
    if (recovering) {
      setBusy(true);
      try {
        const { error } = await createClient().auth.signOut({ scope: "local" });
        if (error) throw error;
      } catch {
        setError("Couldn’t exit password recovery. Try again.");
        return;
      } finally { setBusy(false); }
    }
    changeMode("login");
  }
  async function complete() {
    // Verification creates a session. Only Finish setup creates the member profile.
    try { sessionStorage.removeItem(authDraftKey); } catch {}
    router.replace(accountCompletionPath(new URLSearchParams(window.location.search).get("returnTo"), guardedSignup)); router.refresh();
  }
  async function launchSocial(provider: SignupProvider) {
    setBusy(true); setError("");
    try {
      const returnTo = profileReturnPath(new URLSearchParams(window.location.search).get("returnTo"));
      const callback = new URL("/auth/callback?intent=login", window.location.origin);
      if (returnTo !== "/account") callback.searchParams.set("returnTo", returnTo);
      const { error: authError } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo: callback.href } });
      if (authError) throw authError;
    } catch { setError("Couldn’t open sign-in. Try again."); setBusy(false); setOpeningProvider(null); }
  }
  function handleSignupInterruption(code: unknown) {
    if (code === "adult_verification_required") {
      setAdultKaiPassed(false);
      setToken("");
      return true;
    }
    if (code === "guardian_request_pending") {
      setGuardianRequestPending(true);
      setToken("");
      return true;
    }
    if (code === "age_review_required" || code === "guardian_required") {
      startAgeStep(code === "age_review_required" ? "adult" : "teen");
      return true;
    }
    return false;
  }
  async function social(provider: SignupProvider) {
    if (!oauthReady || locked) return;
    if (!signup) { setOpeningProvider(provider); await launchSocial(provider); return; }
    if (!reviewedSignup || !signupAge || reviewOnlySignup) return;
    if (!token) {
      setError("Complete the security check before continuing.");
      return;
    }
    setBusy(true);
    setOpeningProvider(provider);
    setError("");
    setFieldErrors({});
    let leaving = false;
    try {
      const response = await fetch("/auth/signup/oauth", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider, age: signupAge, dob: signupDob || undefined, captchaToken: token,
          returnTo: new URLSearchParams(window.location.search).get("returnTo"),
        }),
        signal: AbortSignal.timeout(18_000),
      });
      const result = await response.json();
      if (handleSignupInterruption(result.code)) return;
      if (!response.ok || typeof result.url !== "string") {
        setError(result.error || "Couldn’t open signup. Try again.");
        return;
      }
      window.location.assign(result.url);
      leaving = true;
    } catch {
      setError("Couldn’t open signup. Check your connection and try again.");
    } finally {
      if (!leaving) { setBusy(false); setOpeningProvider(null); setToken(""); setAttempt(value => value + 1); }
    }
  }
  async function emailRequest(action: "password" | "send" | "verify" | "recovery") {
    const response = await fetch("/auth/email", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(18_000), body: JSON.stringify({ action, identifier: email.trim(), password: action === "password" ? password : undefined, code: action === "verify" ? code.trim() : undefined, captchaToken: action !== "verify" ? token : undefined, recovery: verification === "recovery" }) });
    const result = await response.json();
    return response.ok ? null : result.error || "Couldn’t complete sign-in. Please try again.";
  }
  async function sendCode() {
    if (locked) return;
    if (!email.trim()) {
      const description = "Enter your username or email address first.";
      setFieldErrors(current => ({ ...current, email: description }));
      document.getElementById("account-email")?.focus();
      setError(description);
      return;
    }
    if (!token) { setError("Complete the security check before requesting a code."); return; }
    if (Date.now() < cooldown) { setError("Please wait a minute before requesting another code."); return; }
    setSending(true); setError(""); setMessage("");
    try {
      const sendError = await emailRequest(mode === "reset" ? "recovery" : "send");
      if (sendError) setError(sendError);
      else { setVerification(mode === "reset" ? "recovery" : "email"); setCooldown(Date.now() + 60000); setMessage("Check your inbox for your verification code."); }
    } catch { setError("Connection interrupted. Please try again."); }
    finally { setSending(false); setToken(""); setAttempt(value => value + 1); }
  }
  async function resendSignupCode() {
    if (locked) return;
    if (Date.now() < cooldown) { setError("Please wait a minute before requesting another code."); return; }
    setError("");
    if (!resendingSignupCode) { setResendingSignupCode(true); return; }
    if (!token) { setError("Complete the security check to send another code."); return; }
    setSending(true);
    try {
      const { error } = await createClient().auth.resend({ type: "signup", email: email.trim(), options: { captchaToken: token } });
      if (error) { setError("We couldn’t send another code. Wait a moment and try again."); return; }
      setCode("");
      setCooldown(Date.now() + 60000);
      setResendingSignupCode(false);
      setMessage("A new code was requested. Check your inbox.");
    } catch { setError("Connection interrupted. Try again."); }
    finally { setSending(false); setToken(""); setAttempt(value => value + 1); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (locked || guardianRequestPending || reviewOnlySignup) return;
    setError("");
    const errors = authSubmissionErrors(event.currentTarget.querySelectorAll<HTMLInputElement>("input"));
    setFieldErrors(errors);
    if (Object.keys(errors).length) { notify.error(Object.values(errors).join(" "), { id: "auth-validation" }); return; }
    notify.dismiss("auth-validation");
    if (codeMode && !verification && !recovering) { await sendCode(); return; }
    if (signup && !verification && (!terms || (asksUsername && !validUsername(normalizeUsername(username))))) {
      setError(asksUsername ? "Choose a valid username and accept the Terms of Service and Privacy Policy." : "Accept the Terms of Service and Privacy Policy to continue.");
      return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      const supabase = createClient();
      if (recovering) {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) setError("Couldn’t update your password. Request a new recovery code and try again."); else await complete();
      } else if (verification) {
        const authError = verification === "signup" ? (await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "signup" })).error?.message : await emailRequest("verify");
        if (authError) setError("That code is invalid or expired. Check it or request a new one.");
        else if (verification === "recovery") { setVerification(null); setPassword(""); setRecovering(true); }
        else await complete();
      } else {
        if (!token) { setError("Complete the security check first."); return; }
        if (signup) {
          let signedIn = false, signupError = "";
          if (guardedSignup) {
            const response = await fetch("/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, password, dob: signupAge === "adult" && signupDob ? signupDob : undefined,
                marketing, captchaToken: token, termsAccepted: terms, age: signupAge }) });
            const result = await response.json();
            if (result.code === "local_signup_email_required") setFieldErrors({ email: result.error });
            if (handleSignupInterruption(result.code)) return;
            if (!response.ok) signupError = result.error || "Couldn’t create your account. Check your details and try again.";
            signedIn = result.signedIn === true;
          } else {
            const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { captchaToken: token, data: { infirals_username: normalizeUsername(username), marketing_opt_in: marketing, terms_accepted: true, terms_version: ACCOUNT_TERMS_VERSION } } });
            if (authError) signupError = "Couldn’t create your account. Check your details and try again.";
            signedIn = Boolean(data.session);
          }
          if (signupError) setError(signupError);
          else if (signedIn) await complete();
          else { setVerification("signup"); setCooldown(Date.now() + 60000); setMessage("Check your inbox for your verification code."); }
        } else {
          const authError = await emailRequest("password");
          if (authError) setError(authError); else await complete();
        }
        setToken(""); setAttempt(value => value + 1);
      }
    } catch { setError("Connection interrupted. Please try again."); }
    finally { setBusy(false); }
  }
  async function cancelUnsubmittedGuardianRequest() {
    if (locked) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/auth/guardian/action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel_unsubmitted", kind: "guardian" }), signal: AbortSignal.timeout(15_000),
      });
      if (response.ok || response.status === 404 || response.status === 409) {
        setGuardianRequestPending(false);
        setToken("");
        setAttempt(value => value + 1);
        if (response.status === 409) setMessage("The request has changed. Continue signup to see the next step.");
      } else setError("Couldn’t cancel the parent request. Try again.");
    } catch { setError("Couldn’t connect. Try cancelling the request again."); }
    finally { setBusy(false); }
  }
  if (reviewedSignup && !restored) return <p className={guardianStyles.stepHint} role="status">Loading signup…</p>;
  if (reviewedSignup && guardianRequestPending) {
    return <div className={guardianStyles.panel} aria-busy={busy}>
      <button className="accounts-step-back" type="button" disabled={locked} onClick={backToAgeOptions}>
        <ArrowLeftIcon size={16} aria-hidden="true" />Back to date of birth
      </button>
      <header className={guardianStyles.intro}>
        <h1 ref={recoveryHeading} tabIndex={-1}>Open parent request</h1>
      </header>
      <div className={guardianStyles.reviewRecovery}>
        <p>If you’re 18 or older and started this request by mistake, cancel it to continue signup.</p>
        <button type="button" className="accounts-submit" disabled={locked} onClick={() => void cancelUnsubmittedGuardianRequest()}>
          {busy ? "Cancelling…" : "Cancel parent request"}
        </button>
      </div>
    </div>;
  }
  if (reviewedSignup && !signupAge) {
    return <GuardianSignupChoice initialStep={reviewStep} teenSignup={teenSignup} liveKaiGuardian={liveKaiGuardian} adultKaiCheck={Boolean(adultKai)}
      onBackToAgeOptions={backToAgeOptions} onChoose={(age, verified, dob) => {
      setSignupAge(age);
      if (dob) setSignupDob(dob);
      if (age === "adult" && adultKai && !dob && !signupDob) setSignupAge(null);
      setAdultKaiPassed(false);
      setAgeVerified(verified);
      setReviewStep(null);
      if (age === "teen") setMarketing(false);
    }} onLogin={() => changeMode("login")} />;
  }
  if (reviewedSignup && signupAge === "adult" && adultKai && !adultKaiPassed) {
    return <KaiAdultVerification dob={signupDob} config={adultKai} onBack={backToAgeOptions} onApproved={() => setAdultKaiPassed(true)} />;
  }
  const hasGuardianApproval = reviewedSignup && signupAge === "teen";
  const hasConfirmedEmail = hasGuardianApproval || (reviewedSignup && ageVerified);
  const hasSignupNotice = hasConfirmedEmail || (reviewedSignup && adultKaiPassed);
  const signupEmailHint = hasGuardianApproval
    ? "Use the email your parent approved for any signup method. Your account stays private."
    : hasConfirmedEmail ? "Use your confirmed email for any signup method." : null;
  return <div className="accounts-flow accounts-reference-form" data-flow={mode} data-code-sent={Boolean(verification)} aria-busy={locked}>
    {(reviewedSignup || mode === "reset" || mode === "otp" || verification) && <button type="button" className="accounts-step-back" disabled={locked}
      onClick={() => reviewedSignup ? backToAgeOptions() : verification ? changeVerificationEmail() : void backToLogin()}>
      <ArrowLeftIcon size={16} aria-hidden="true" />{reviewedSignup ? "Back to date of birth" : verification ? "Back to email" : "Back to login"}
    </button>}
    <h1><AuthFadeText texts={titles} value={title} className="accounts-morph" /></h1>
    {accountRequired && <AccountDialog open={missingAccount && restored && !signup}
      onOpenChange={open => {
        setMissingAccount(open);
        if (open) return;
        const url = new URL(location.href);
        url.searchParams.delete("error");
        history.replaceState(history.state, "", url);
      }}
      onCloseAutoFocus={event => { event.preventDefault(); document.getElementById("account-email")?.focus({ preventScroll: true }); }}
      title="No account found" description="There’s no INFIRALS account for the email you selected. Create an account or sign in with a different email."
      action={<button type="button" className="privacy-primary" onClick={() => changeMode("signup")}>Create an account</button>} />}
    {verification && <p className={guardianStyles.stepHint}>Enter the verification code from your inbox.</p>}
    {mode === "reset" && !verification && !recovering && <p className={guardianStyles.stepHint}>We’ll email you a code to reset your password.</p>}
    {hasSignupNotice && <div className={guardianStyles.signupNotice} role="status">
      <p className={guardianStyles.signupStatus}><ShieldCheckIcon size={17} weight="bold" aria-hidden="true" />
        {hasGuardianApproval ? "Signup email approved" : "Age verified"}
      </p>
      {signupEmailHint && <p id="signup-reviewed-email">{signupEmailHint}</p>}
    </div>}
    {showSocial && <div className="accounts-provider-space">
      <div className="accounts-social">
        <button type="button" aria-label={signup ? "Sign up with Google" : "Continue with Google"} aria-describedby={signupEmailHint ? "signup-reviewed-email" : undefined} disabled={locked || !oauthReady} onClick={() => social("google")}>
          <GoogleColorLogoIcon size={18} aria-hidden="true" />
          {openingProvider === "google" ? <span>Opening Google…</span> : reviewedSignup ? <span>Google</span> : <>
            <span className="accounts-provider-full"><AuthFadeText texts={["Sign up with Google", "Continue with Google"]} value={signup ? "Sign up with Google" : "Continue with Google"} /></span>
            <span className="accounts-provider-short">Google</span>
          </>}
        </button>
        <button type="button" aria-label={signup ? "Sign up with Discord" : "Continue with Discord"} aria-describedby={signupEmailHint ? "signup-reviewed-email" : undefined} disabled={locked || !oauthReady} onClick={() => social("discord")}>
          <DiscordLogoIcon size={18} color="#5865f2" aria-hidden="true" />
          {openingProvider === "discord" ? <span>Opening Discord…</span> : reviewedSignup ? <span>Discord</span> : <>
            <span className="accounts-provider-full"><AuthFadeText texts={["Sign up with Discord", "Continue with Discord"]} value={signup ? "Sign up with Discord" : "Continue with Discord"} /></span>
            <span className="accounts-provider-short">Discord</span>
          </>}
        </button>
      </div>
      {!oauthReady && !signup && <p className="accounts-provider-note">Google and Discord sign-in are currently unavailable.</p>}
      <div className="accounts-divider"><span>or</span></div>
    </div>}
    <form noValidate onSubmit={submit}>
      {asksUsername && <div className="accounts-username-space"><label htmlFor="account-username"><span>Username <strong className="accounts-required-mark" aria-hidden="true">*</strong></span><input id="account-username" name="username" {...fieldAccessibility("username")} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={3} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,23}" placeholder="Choose your username" value={username} disabled={locked || Boolean(verification)} onChange={event => setUsername(event.target.value)} /></label></div>}
      <label htmlFor="account-email">{signup ? "Email" : "Username or email"}
        <input id="account-email" name="email" {...fieldAccessibility("email")}
          aria-describedby={[signupEmailHint && "signup-reviewed-email", signup && fieldErrors.email && "account-email-error"].filter(Boolean).join(" ") || undefined}
          type={signup ? "email" : "text"} autoComplete={signup ? "email" : "username"} required maxLength={254}
          placeholder={signup ? "you@example.com" : "Your username or email address"} value={email}
          readOnly={Boolean(verification) || recovering} disabled={locked} onChange={event => {
            setEmail(event.target.value);
            if (fieldErrors.email) setFieldErrors(current => ({ ...current, email: "" }));
          }} />
        {signup && fieldErrors.email && <span id="account-email-error" className={guardianStyles.emailError}>{fieldErrors.email}</span>}
      </label>
      {mode === "otp" && !verification && <div className={`accounts-reference-credential ${guardianStyles.codeMethod}`}>
        <AuthMethodSwitch code disabled={locked} onChange={value => changeMode(value ? "otp" : "login")} />
      </div>}
      {verification && <label className="accounts-reference-credential" htmlFor="account-code">Verification code
        <input ref={codeInput} id="account-code" name="code" {...fieldAccessibility("code")} autoComplete="one-time-code"
          inputMode="numeric" pattern="[0-9]{6,10}" minLength={6} maxLength={10} required value={code}
          disabled={locked} onChange={event => setCode(event.target.value)} />
      </label>}
      {needsPassword && <div className="accounts-reference-credential">
        <div className="accounts-label-row">
          <label htmlFor="account-password">{recovering ? "New password" : "Password"}</label>
          {mode === "login" && <AuthMethodSwitch code={false} disabled={locked}
            onChange={value => changeMode(value ? "otp" : "login")} />}
        </div>
        <div className="accounts-credential-entry">
          <div className="accounts-input">
            <input id="account-password" name="password" {...fieldAccessibility("password")}
              type={showPassword ? "text" : "password"} autoComplete={signup || recovering ? "new-password" : "current-password"}
              minLength={signup || recovering ? 8 : 1} maxLength={128} required value={password} disabled={locked}
              onChange={event => setPassword(event.target.value)} />
            <button type="button" className="accounts-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"}
              disabled={locked} onClick={() => setShowPassword(value => !value)}>
              {showPassword ? <EyeSlashIcon size={18} aria-hidden="true" /> : <EyeIcon size={18} aria-hidden="true" />}
            </button>
          </div>
          <span className="accounts-credential-prompt" aria-hidden="true" data-filled={Boolean(password)}>Enter your password</span>
        </div>
        <div className="accounts-credential-help">{mode === "login" && <button type="button" className="accounts-text-button"
          disabled={locked} onClick={() => changeMode("reset")}>Forgot your password?</button>}</div>
      </div>}
      {signup && !verification && <div className="accounts-preferences-space">
        {signupAge !== "teen" && <label className="accounts-checkbox">
          <LeverSwitch checked={marketing} disabled={locked} onChange={event => setMarketing(event.target.checked)} />
          <span>I’d like to receive INFIRALS news and updates by email.</span>
        </label>}
        <label className="accounts-checkbox">
          <LeverSwitch name="terms" {...fieldAccessibility("terms")} required checked={terms} disabled={locked}
            onChange={event => setTerms(event.target.checked)} />
          <span>I agree to the <LegalPolicyDialog policy="terms" /> and <LegalPolicyDialog policy="privacy" /> <span className="accounts-required-mark" aria-hidden="true">*</span></span>
        </label>
      </div>}
      {needsSecurityCheck && !reviewOnlySignup && <div className="accounts-security-slot"><Turnstile onToken={onToken} attempt={attempt} /></div>}
      {reviewOnlySignup && <p className={guardianStyles.signupReviewNote} role="status">Account creation is currently unavailable.</p>}
      <button className="accounts-submit" type="submit" disabled={locked || reviewOnlySignup}>{sending ? "Sending code…" : busy && !openingProvider ? "Please wait…" : verification ? "Verify code" : recovering ? "Save password" : codeMode ? "Send code" : signup ? "Create account" : "Sign in"}</button>
    </form>
    {!verification && !recovering && (mode === "login" || mode === "otp" || signup) && <div className="accounts-switch-space"><p className="accounts-switch">{signup ? "Already have an account?" : "Don’t have an account?"}<button type="button" disabled={locked} onClick={() => changeMode(signup ? "login" : "signup")}>{signup ? "Log in" : "Sign up"}</button></p></div>}
    {verification && <div className="accounts-secondary-actions">
      <button type="button" className="accounts-text-button" disabled={locked || cooldownSeconds > 0} onClick={() => {
        if (verification === "signup") { void resendSignupCode(); return; }
        if (Date.now() < cooldown) { setError("Please wait a minute before requesting another code."); return; }
        setVerification(null); setCode(""); setMessage("");
      }}>{cooldownSeconds > 0 ? `Request a new code in ${cooldownSeconds}s` : resendingSignupCode ? "Send a new code" : "Request a new code"}</button>
    </div>}
  </div>;
}
