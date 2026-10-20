"use client";
import { LeverSwitch } from "@/components/ui/lever-switch";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeftIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { GoogleColorLogoIcon, DiscordLogoIcon } from "@/components/brand-icons";
import { LegalPolicyDialog } from "./legal-policy-dialog";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizeUsername, validUsername, ACCOUNT_TERMS_VERSION } from "@/lib/accounts/profile";
import { Turnstile } from "./turnstile";
import { AuthFadeText } from "./auth-fade-text";
import { AuthMethodSwitch } from "@/components/ui/auth-method-switch";
import { motion } from "motion/react";
import { useMotionPreference } from "@/lib/motion-preference";
import { notify } from "@/components/ui/site-toaster";
import { authSubmissionErrors } from "@/lib/accounts/field-validation";
import { authDraftKey, readAuthDraft, serializeAuthDraft, setAuthView, type AuthMode, type AuthVerification } from "@/lib/accounts/auth-view";
import { profileReturnPath } from "@/lib/accounts/return-path";

type Mode = AuthMode;
type Verification = AuthVerification;
const titles = ["Welcome back", "Create an account", "Reset password", "Check your email", "New password"];
const credentialPrompts = ["Enter your password", "Enter your code"];
const codeActions = ["Send code", "Sending…", "Code sent"];

export function AuthForm({ initialMode = "login", onModeChange }: { initialMode?: Mode; onModeChange?: (mode: Mode, apply: () => void) => void }) {
  const router = useRouter();
  const animate = useMotionPreference();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [restored, setRestored] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [terms, setTerms] = useState(false);
  const [code, setCode] = useState("");
  const codeInput = useRef<HTMLInputElement>(null);
  const [verification, setVerification] = useState<Verification | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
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
        setEmail(draft.email); setUsername(draft.username); setMarketing(draft.marketing); setTerms(draft.terms);
        setVerification(draft.verification); setRecovering(recoveringSession); setCooldown(draft.cooldown);
        if (draft.verification) setMessage("Check your inbox for your verification code.");
      }
      setRestored(true);
    })();
    return () => { active = false; };
  }, [initialMode, setMessage]);
  useEffect(() => {
    if (!restored) return;
    try { sessionStorage.setItem(authDraftKey, serializeAuthDraft({ mode, email, username, marketing, terms, verification, recovering, cooldown })); } catch {}
  }, [restored, mode, email, username, marketing, terms, verification, recovering, cooldown]);
  const onToken = useCallback((value: string) => setToken(value), []);
  const locked = busy || sending || !restored;
  useEffect(() => { if (verification && !locked) codeInput.current?.focus(); }, [verification, locked]);
  const signup = mode === "signup";
  const codeMode = mode === "otp" || mode === "reset" || Boolean(verification);
  const showSocial = !verification && !recovering && mode !== "reset";
  const title = recovering ? titles[4] : verification && signup ? titles[3] : signup ? titles[1] : mode === "reset" ? titles[2] : titles[0];
  function changeMode(next: Mode) {
    const apply = () => { setMode(next); setVerification(null); setRecovering(false); setCode(""); setShowPassword(false); setError(""); setFieldErrors({}); notify.dismiss("auth-validation"); setMessage(""); setToken(""); setAttempt(value => value + 1); };
    if (onModeChange) onModeChange(next, apply); else { setAuthView(next); apply(); }
  }
  async function complete() {
    // Verification creates a session. Only Finish setup creates the member profile.
    try { sessionStorage.removeItem(authDraftKey); } catch {}
    router.replace(profileReturnPath(new URLSearchParams(window.location.search).get("returnTo"))); router.refresh();
  }
  async function social(provider: "google" | "discord") {
    setBusy(true); setError("");
    try {
      const returnTo = profileReturnPath(new URLSearchParams(window.location.search).get("returnTo"));
      // The ordinary account destination is the callback's default. Keep this
      // URL identical to its exact provider allowlist entry; visitor returns
      // still carry their validated canonical path.
      const callback = `${window.location.origin}/auth/callback${returnTo === "/account" ? "" : `?returnTo=${encodeURIComponent(returnTo)}`}`;
      const { error: authError } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo: callback } });
      if (authError) { setError("Couldn’t open sign-in. Please try again."); setBusy(false); }
    } catch { setError("Connection interrupted. Please try again."); setBusy(false); }
  }
  async function emailRequest(action: "password" | "send" | "verify" | "recovery") {
    const response = await fetch("/auth/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, identifier: email.trim(), password: action === "password" ? password : undefined, code: action === "verify" ? code.trim() : undefined, captchaToken: action !== "verify" ? token : undefined, recovery: verification === "recovery" }) });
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
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (locked) return;
    setError("");
    const errors = authSubmissionErrors(event.currentTarget.querySelectorAll<HTMLInputElement>("input"));
    setFieldErrors(errors);
    if (Object.keys(errors).length) { notify.error(Object.values(errors).join(" "), { id: "auth-validation" }); return; }
    notify.dismiss("auth-validation");
    if (codeMode && !verification && !recovering) { await sendCode(); return; }
    if (signup && !verification && (!validUsername(normalizeUsername(username)) || !terms)) { setError("Choose a valid username and accept the Terms of Service and Privacy Policy."); return; }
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
          const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { captchaToken: token, data: { infirals_username: normalizeUsername(username), marketing_opt_in: marketing, terms_accepted: true, terms_version: ACCOUNT_TERMS_VERSION } } });
          if (authError) setError("Couldn’t create your account. Please check your details and try again.");
          else if (data.session) await complete();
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
  const credentialTitle = codeMode && !recovering ? "Code" : recovering ? "New password" : "Password";
  return <div className="accounts-flow accounts-reference-form" data-flow={mode} aria-busy={locked}>
    {mode === "reset" && <button type="button" className="accounts-back-button" disabled={locked} onClick={() => changeMode("login")}><ArrowLeftIcon size={18} aria-hidden="true" />Back to login</button>}
    <h1><AuthFadeText texts={titles} value={title} className="accounts-morph" /></h1>
    <div className="accounts-provider-space" data-visible={showSocial}>{showSocial && <><div className="accounts-social"><button type="button" aria-label={signup ? "Sign up with Google" : "Continue with Google"} disabled={locked} onClick={() => social("google")}><GoogleColorLogoIcon size={18} aria-hidden="true" /><span className="accounts-provider-full"><AuthFadeText texts={["Sign up with Google", "Continue with Google"]} value={signup ? "Sign up with Google" : "Continue with Google"} /></span><span className="accounts-provider-short">Google</span></button><button type="button" aria-label={signup ? "Sign up with Discord" : "Continue with Discord"} disabled={locked} onClick={() => social("discord")}><DiscordLogoIcon size={18} color="#5865f2" aria-hidden="true" /><span className="accounts-provider-full"><AuthFadeText texts={["Sign up with Discord", "Continue with Discord"]} value={signup ? "Sign up with Discord" : "Continue with Discord"} /></span><span className="accounts-provider-short">Discord</span></button></div><div className="accounts-divider"><span>or</span></div></>}</div>
    <form noValidate onSubmit={submit}>
      <div className="accounts-username-space">{signup && <label htmlFor="account-username"><span>Username <strong className="accounts-required-mark" aria-hidden="true">*</strong></span><input id="account-username" name="username" {...fieldAccessibility("username")} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={3} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,23}" placeholder="Choose your username" value={username} disabled={locked || Boolean(verification)} onChange={event => setUsername(event.target.value)} /></label>}</div>
      <label htmlFor="account-email">{signup ? "Email" : "Username or email"}<input id="account-email" name="email" {...fieldAccessibility("email")} type={signup ? "email" : "text"} autoComplete={signup ? "email" : "username"} required maxLength={254} placeholder={signup ? "you@example.com" : "Your username or email address"} value={email} readOnly={Boolean(verification) || recovering} disabled={locked} onChange={event => setEmail(event.target.value)} /></label>
      <div className="accounts-reference-credential"><div className="accounts-label-row"><label htmlFor={codeMode && !recovering ? "account-code" : "account-password"}><AuthFadeText texts={["Password", "Code", "New password"]} value={credentialTitle} /></label>{!signup && !recovering && mode !== "reset" && <AuthMethodSwitch code={mode === "otp"} disabled={locked} onChange={value => changeMode(value ? "otp" : "login")} />}</div>
        <div className="accounts-credential-entry" data-code={codeMode && !recovering}>
        {codeMode && !recovering ? <div className="accounts-code-row"><div className="accounts-input accounts-code-input"><input ref={codeInput} id="account-code" name="code" {...fieldAccessibility("code")} aria-label="Verification code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" minLength={6} maxLength={10} placeholder="" required={Boolean(verification)} value={code} disabled={locked || !verification} onChange={event => setCode(event.target.value)} /></div><motion.button initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: animate ? .3 : 0 }} className="accounts-send-code" type="button" disabled={locked || Boolean(verification)} onClick={sendCode}><AuthFadeText texts={codeActions} value={sending ? "Sending…" : verification ? "Code sent" : "Send code"} /></motion.button></div> : <div className="accounts-input"><input id="account-password" name="password" {...fieldAccessibility("password")} type={showPassword ? "text" : "password"} autoComplete={signup || recovering ? "new-password" : "current-password"} minLength={signup || recovering ? 8 : 1} maxLength={128} required placeholder="" value={password} disabled={locked} onChange={event => setPassword(event.target.value)} /><button type="button" className="accounts-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} disabled={locked} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeSlashIcon size={18} aria-hidden="true" /> : <EyeIcon size={18} aria-hidden="true" />}</button></div>}
        <span className="accounts-credential-prompt" aria-hidden="true" data-filled={Boolean(codeMode && !recovering ? code : password)}><AuthFadeText texts={credentialPrompts} value={credentialPrompts[codeMode && !recovering ? 1 : 0]} /></span>
        
        </div>
        <div className="accounts-credential-help">{!signup && !recovering && !codeMode && <button type="button" className="accounts-text-button" disabled={locked} onClick={() => changeMode("reset")}>Forgot your password?</button>}</div>
      </div>
      <div className="accounts-preferences-space">{signup && !verification && <><label className="accounts-checkbox"><LeverSwitch checked={marketing} disabled={locked} onChange={event => setMarketing(event.target.checked)} /><span>I’d like to receive INFIRALS news and updates by email.</span></label><label className="accounts-checkbox"><LeverSwitch name="terms" {...fieldAccessibility("terms")} required checked={terms} disabled={locked} onChange={event => setTerms(event.target.checked)} /><span>I agree to the <LegalPolicyDialog policy="terms" /> and <LegalPolicyDialog policy="privacy" /> <span className="accounts-required-mark" aria-hidden="true">*</span></span></label></>}</div>
      <div className="accounts-security-slot">{!verification && !recovering && <Turnstile onToken={onToken} attempt={attempt} />}</div>
      <button className="accounts-submit" type="submit" disabled={locked}>{locked ? "Please wait…" : verification ? "Verify code" : recovering ? "Save password" : codeMode ? "Send code" : signup ? "Submit" : "Sign in"}</button>
    </form>
    <div className="accounts-switch-space"><p className="accounts-switch">{signup ? "Already have an account?" : "Don’t have an account?"}<button type="button" disabled={locked} onClick={() => changeMode(signup ? "login" : "signup")}>{signup ? "Log in" : "Sign up"}</button></p></div>
    {verification && <div className="accounts-secondary-actions"><button type="button" className="accounts-text-button" disabled={locked} onClick={() => { if (Date.now() < cooldown) { setError("Please wait a minute before requesting another code."); return; } setVerification(null); setCode(""); setMessage(""); }}>Request a new code</button><button type="button" className="accounts-text-button" disabled={locked} onClick={() => { setVerification(null); setCode(""); setMessage(""); }}>Change email address</button></div>}
  </div>;
}
