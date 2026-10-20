"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Popover } from "radix-ui";
import { Info } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import type { ProfileTheme } from "./profile-editor-model";
import styles from "./profile-public-profile.module.css";
import overlay from "./profile-overlay.module.css";

export function ProfileFieldHelp({ label, theme, children }: {label: string; theme: ProfileTheme; children: ReactNode}) {
  const [open, setOpen] = useState(false);
  const [font, setFont] = useState("");
  const [paint, setPaint] = useState<CSSProperties>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function clear() { if (timer.current) clearTimeout(timer.current); }
  function closeLater() { clear(); timer.current = setTimeout(() => setOpen(false), 180); }
  function capture(button: HTMLButtonElement) {
    const control = getComputedStyle(button);
    const card = button.closest('[data-profile-glass]');
    const surface = card ? getComputedStyle(card) : control;
    setFont(control.getPropertyValue("--font-profile-card"));
    setPaint({"--profile-glass-background":surface.backgroundImage,"--profile-glass-border":surface.borderColor,"--profile-glass-shadow":surface.boxShadow} as CSSProperties);
  }
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return <Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger asChild><button type="button" className={styles.fieldHelp} aria-label={label} onPointerEnter={event => { capture(event.currentTarget); if (event.pointerType === "mouse") { clear(); setOpen(true); } }} onPointerLeave={event => { if (event.pointerType === "mouse") closeLater(); }} onFocus={event => capture(event.currentTarget)} onClick={event => { event.preventDefault(); clear(); setOpen(true); }}><Info size={16} aria-hidden="true" /></button></Popover.Trigger><Popover.Portal><Popover.Content asChild side="top" align="start" sideOffset={8} collisionPadding={16} onOpenAutoFocus={event => event.preventDefault()}><ProfileGlassCard className={`${styles.dobTooltip} ${overlay.surface}`} data-profile-theme={theme.mode} aria-label={label} onPointerEnter={clear} onPointerLeave={closeLater} style={{...paint,"--font-profile-card":font,"--profile-text-color":theme.text} as CSSProperties}>{children}</ProfileGlassCard></Popover.Content></Popover.Portal></Popover.Root>;
}
