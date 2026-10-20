"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useProfileWindowFit } from "./use-profile-window-fit";
import { defaultProfileTheme, type ProfileTheme } from "./profile-editor-model";
import { ProfileMotionContext } from "./profile-form-controls";
import pageDesign from "@/components/ui/page-design.module.css";
import styles from "./owner-dashboard.module.css";
import workspace from "./profile-workspace.module.css";
import "./profile-quick-menu-theme.css";

export function ProfileWorkspace({ theme, cardFontClassName = "", reduceEffects = false, children }: { theme: ProfileTheme; cardFontClassName?: string; reduceEffects?: boolean; children: ReactNode }) {
  const fit = useProfileWindowFit();
  useEffect(() => {
    const body = document.body;
    const keys = ["--profile-quick-start", "--profile-quick-end", "--profile-quick-text"];
    const previous = keys.map(key => [key, body.style.getPropertyValue(key)]);
    const previousMode = body.getAttribute("data-profile-quick-theme");
    body.setAttribute("data-profile-quick-theme", theme.mode);
    [theme.start, theme.end, theme.text].forEach((value, index) => body.style.setProperty(keys[index], value));
    return () => {
      if (previousMode === null) body.removeAttribute("data-profile-quick-theme");
      else body.setAttribute("data-profile-quick-theme", previousMode);
      previous.forEach(([key, value]) => { if (value) body.style.setProperty(key, value); else body.style.removeProperty(key); });
    };
  }, [theme.start, theme.end, theme.text, theme.mode]);
  useEffect(() => {
    const added = cardFontClassName.split(/\s+/).filter(token => token && !document.body.classList.contains(token));
    added.forEach(token => document.body.classList.add(token));
    return () => added.forEach(token => document.body.classList.remove(token));
  }, [cardFontClassName]);
  return <ProfileMotionContext.Provider value={reduceEffects}><main id="main" data-nav-tone="canvas" data-profile-theme={theme.mode} data-custom-font={theme.text !== defaultProfileTheme.text} data-reduce-effects={reduceEffects} className={`${pageDesign.page} ${styles.page} ${workspace.workspace} ${cardFontClassName}`} style={{ "--profile-fit-scale": fit.scale, "--profile-layout-height": `${fit.height}px`, "--profile-theme-start": theme.start, "--profile-theme-end": theme.end, "--profile-text-color": theme.text } as CSSProperties}>{children}</main></ProfileMotionContext.Provider>;
}

export function ProfilePanelStack({ disabled = false, hidden = false, children }: { disabled?: boolean; hidden?: boolean; children: ReactNode }) {
  return <fieldset disabled={disabled} hidden={hidden} className={`${styles.panelStack} ${workspace.panels}`}>{children}</fieldset>;
}
