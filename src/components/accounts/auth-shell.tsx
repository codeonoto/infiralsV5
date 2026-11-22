"use client";

import { MotionConfig, motion, useAnimationControls } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/lib/motion-preference";
import { AuthForm } from "./auth-form";
import { AccountArt } from "./account-art";
import { notify } from "@/components/ui/site-toaster";
import { setAuthView, type AuthMode } from "@/lib/accounts/auth-view";
import type { KaiAdultView } from "./kai-adult-verification";

const switchDuration = .34;

export function AuthShell({ callbackError, accountRequired = false, oauthReady = false, initialMode = "login", guardedSignup = false, teenSignup = false, adultKai, liveKaiGuardian = false, initialTeenApproval = false }: {
  callbackError?: string; initialMode?: AuthMode; guardedSignup?: boolean; teenSignup?: boolean; adultKai?: KaiAdultView;
  liveKaiGuardian?: boolean; initialTeenApproval?: boolean; accountRequired?: boolean; oauthReady?: boolean;
}) {
  const shell = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const signup = mode === "signup";
  const [switching, setSwitching] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  const sequence = useRef(0);
  const finishSlide = useRef<(() => void) | null>(null);
  const [phase, setPhase] = useState("idle");
  const animate = useMotionPreference();
  const [mobile, setMobile] = useState(false);
  const form = useAnimationControls();
  useEffect(() => {
    if (callbackError) notify.error(callbackError, { id: "auth-callback" });
  }, [callbackError]);
  useEffect(() => {
    const query = window.matchMedia("(max-width:800px)");
    const sync = () => {
      setMobile(query.matches);
      if (query.matches) { finishSlide.current?.(); finishSlide.current = null; }
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const page = shell.current?.closest<HTMLElement>(".accounts-page");
    if (!page) return;
    let visible = false;
    const sync = () => { page.dataset.ambientActive = String(animate && visible && !document.hidden); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(page);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); delete page.dataset.ambientActive; };
  }, [animate]);
  useEffect(() => {
    if (!animate) {
      const current = ++sequence.current;
      form.stop();
      finishSlide.current?.();
      finishSlide.current = null;
      void form.start({ opacity: 1, filter: "none", transition: { duration: 0 } }).then(() => {
        if (sequence.current !== current) return;
        pending.current?.();
        pending.current = null;
        setSwitching(false);
        setPhase("idle");
      });
    }
  }, [animate, form]);
  useEffect(() => () => { sequence.current += 1; pending.current = null; finishSlide.current?.(); finishSlide.current = null; form.stop(); }, [form]);
  const changeMode = useCallback(async (next: AuthMode, apply: () => void) => {
    if (pending.current) return;
    setAuthView(next);
    if (!animate || (next === "signup") === signup) { setMode(next); apply(); return; }
    const current = ++sequence.current;
    pending.current = apply;
    setSwitching(true);
    setPhase("fading-out");
    const fadeOut = { opacity: 0, filter: "blur(4px)", transition: { duration: .28, ease: [.4, 0, .6, 1] as const } };
    await form.start(fadeOut);
    if (sequence.current !== current) return;
    const slide = mobile ? null : new Promise<void>(resolve => { finishSlide.current = resolve; });
    setPhase("sliding");
    setMode(next);
    // Reveal the form after the welcome panel finishes travelling.
    if (slide) await slide;
    if (sequence.current !== current) return;
    apply();
    setPhase("fading-in");
    const fadeIn = { opacity: 1, filter: "blur(0px)", transition: { duration: .34, ease: [.22, 1, .36, 1] as const } };
    await form.start(fadeIn);
    if (sequence.current !== current) return;
    form.set({ opacity: 1, filter: "none" });
    pending.current = null;
    setSwitching(false);
    setPhase("idle");
  }, [animate, signup, form, mobile]);
  const transition = animate ? { duration: switchDuration, ease: [.22, 1, .36, 1] as const } : { duration: 0 };
  // The shared preference sets every duration to zero when motion is off.
  return <MotionConfig reducedMotion="never"><section ref={shell} className="accounts-card accounts-auth-shell accounts-fixed-shell" data-signup={signup} data-switching={switching} data-transition-phase={phase}>
    <motion.div layout={mobile ? false : "position"} layoutDependency={signup} className="accounts-art-frame" transition={{ layout: transition }} onLayoutAnimationComplete={() => { finishSlide.current?.(); finishSlide.current = null; }}><div className="accounts-art-motion"><AccountArt fixedQuote /></div></motion.div>
    <motion.div layout={mobile ? false : "position"} layoutDependency={signup} className="accounts-form-wrap" transition={{ layout: transition }}><motion.div animate={form} inert={switching}>
      {callbackError && <p className="accounts-error" role="alert">{callbackError}</p>}
      <AuthForm initialMode={initialMode} onModeChange={changeMode} accountRequired={accountRequired} oauthReady={oauthReady} guardedSignup={guardedSignup} teenSignup={teenSignup}
        adultKai={adultKai} liveKaiGuardian={liveKaiGuardian} initialTeenApproval={initialTeenApproval} />
    </motion.div></motion.div>
  </section></MotionConfig>;
}
