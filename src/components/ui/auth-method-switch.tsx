"use client";

import { LayoutGroup, motion } from "motion/react";
import { useId } from "react";
import { KeyRoundIcon, MailIcon } from "lucide-react";
import { useMotionPreference } from "@/lib/motion-preference";

// The supplied switcher's shared spring indicator, adapted to authentication.
export function AuthMethodSwitch({ code, disabled, onChange }: { code: boolean; disabled: boolean; onChange: (code: boolean) => void }) {
  const id = useId();
  const animate = useMotionPreference();
  return <LayoutGroup id={id}><div className="accounts-method-switch" role="radiogroup" aria-label="Email sign-in method">
    {[false, true].map(value => <button key={String(value)} type="button" role="radio" aria-checked={code === value} tabIndex={code === value ? 0 : -1} aria-label={value ? "Email code" : "Password"} title={value ? "Email code" : "Password"} disabled={disabled} onClick={() => onChange(value)} onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? false : event.key === "End" ? true : !value;
      onChange(next);
      const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button");
      buttons?.[next ? 1 : 0]?.focus();
    }}>
      {code === value && <motion.span className="accounts-method-indicator" layoutId="auth-method" transition={animate ? { type: "spring", bounce: .3, duration: .6 } : { duration: 0 }} />}
      <span className="accounts-method-label">{value ? <MailIcon size={17} aria-hidden="true" /> : <KeyRoundIcon size={17} aria-hidden="true" />}</span>
    </button>)}
  </div></LayoutGroup>;
}
