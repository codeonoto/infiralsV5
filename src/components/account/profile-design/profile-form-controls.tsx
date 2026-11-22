"use client";

import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { Select } from "radix-ui";
import { motion, useReducedMotion } from "motion/react";
import { CaretDown, Check } from "@phosphor-icons/react";
import styles from "./profile-form-controls.module.css";

// Checkbox and switch adapted from kyle1dev and TimTrayler (MIT).
// Attribution and full license: docs/accounts/profile/THIRD-PARTY-UI.md.
export function ProfileCheckbox({ label, checked, onChange, toggle = false, disabled = false }: { label: string; checked: boolean; onChange: (checked: boolean) => void; toggle?: boolean; disabled?: boolean }) {
  return <label className={toggle ? styles.switch : styles.checkbox}>
    <input type="checkbox" role={toggle ? "switch" : undefined} aria-label={label} checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />
    {toggle ? <span className={styles.slider} aria-hidden="true" /> : <span className={styles.wrapper} aria-hidden="true"><span className={styles.background} /><svg viewBox="0 0 24 24" className={styles.checkIcon} fill="none"><path d="M4 12L10 18L20 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
  </label>;
}

export type SelectOption = { value: string; label: string; icon?: ReactNode };
export const ProfileMotionContext = createContext(false);
export function ProfileSelect({ label, value, onChange, options, id, bold = false, placeholder, disabled, theme, fontClass }: {
  label: string; value: string; onChange: (value: string) => void; options: SelectOption[]; id?: string;
  bold?: boolean; placeholder?: string; disabled?: boolean; theme?: "light" | "dark"; fontClass?: string;
}) {
  const uid = useId();
  const systemReduced = useReducedMotion();
  const forceReduced = useContext(ProfileMotionContext);
  const reduced = systemReduced || forceReduced;
  const [highlighted, setHighlighted] = useState(value);
  const [open, setOpen] = useState(false);
  return <Select.Root value={value} onValueChange={onChange} open={open} disabled={disabled} onOpenChange={next => { setOpen(next); if (next) setHighlighted(value); }}>
    <Select.Trigger id={id} className={styles.select} data-bold={bold || undefined} aria-label={label}><Select.Value placeholder={placeholder} /><Select.Icon><motion.span style={{ display: "flex" }} animate={{ rotate: open ? 180 : 0 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 700, damping: 46, mass: .5 }}><CaretDown size={15} aria-hidden="true" /></motion.span></Select.Icon></Select.Trigger>
    <Select.Portal><Select.Content asChild position="popper" sideOffset={6} collisionPadding={12}><motion.div className={fontClass ? `${fontClass} ${styles.options}` : styles.options} data-profile-theme={theme} data-bold={bold || undefined} initial={reduced ? false : { opacity: 0, scale: .94, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 620, damping: 38, mass: .6, opacity: { duration: .12, ease: [.23, 1, .32, 1] } }}>
      <Select.ScrollUpButton className={styles.scrollButton}>Scroll up</Select.ScrollUpButton>
      <Select.Viewport>{options.map(option => <Select.Item key={option.value} value={option.value} className={styles.option} onFocus={() => setHighlighted(option.value)} onPointerMove={() => setHighlighted(option.value)}>
        {highlighted === option.value && <motion.span className={styles.highlight} layoutId={`select-${uid}`} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 700, damping: 46, mass: .5 }} />}
        <Select.ItemText><span style={{display:"inline-flex",alignItems:"center",gap:8}}>{option.icon&&<span aria-hidden="true" style={{display:"flex"}}>{option.icon}</span>}{option.label}</span></Select.ItemText><Select.ItemIndicator><motion.span initial={{ scale: .7 }} animate={{ scale: 1 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 34, mass: .45 }}><Check size={15} aria-hidden="true" /></motion.span></Select.ItemIndicator>
      </Select.Item>)}</Select.Viewport><Select.ScrollDownButton className={styles.scrollButton}>Scroll down</Select.ScrollDownButton>
    </motion.div></Select.Content></Select.Portal>
  </Select.Root>;
}

export function stringOptions(values: string[]): SelectOption[] { return values.map(value => ({ value, label: value })); }
