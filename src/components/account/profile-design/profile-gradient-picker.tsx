"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowsClockwise, Check, Shuffle, X } from "@phosphor-icons/react";
import { defaultProfileTheme, type ProfileTheme } from "./profile-editor-model";
import styles from "./profile-owner-panels.module.css";

export function ProfileGradientPicker({ theme, onChange }: { theme: ProfileTheme; onChange: (value: ProfileTheme) => void }) {
  const [colors, setColors] = useState({ start: theme.start, end: theme.end });
  const picker = useRef<HTMLDivElement>(null);
  function preview(next: { start: string; end: string }) {
    const workspace = picker.current?.closest<HTMLElement>("[data-profile-theme]");
    workspace?.style.setProperty("--profile-theme-start", next.start);
    workspace?.style.setProperty("--profile-theme-end", next.end);
  }
  useEffect(() => {
    const workspace = picker.current?.closest<HTMLElement>("[data-profile-theme]");
    const inputs = picker.current?.querySelectorAll<HTMLInputElement>("input[type=color]");
    const apply = () => {
      if (!workspace || !inputs) return;
      workspace.style.setProperty("--profile-theme-start", inputs[0].value);
      workspace.style.setProperty("--profile-theme-end", inputs[1].value);
    };
    workspace?.style.setProperty("--profile-theme-start", theme.start);
    workspace?.style.setProperty("--profile-theme-end", theme.end);
    inputs?.forEach(input => input.addEventListener("change", apply));
    return () => {
      inputs?.forEach(input => input.removeEventListener("change", apply));
      workspace?.style.setProperty("--profile-theme-start", theme.start);
      workspace?.style.setProperty("--profile-theme-end", theme.end);
    };
  }, [theme.start, theme.end]);
  function choose(next: { start: string; end: string }) { setColors(next); preview(next); }
  const dirty = colors.start !== theme.start || colors.end !== theme.end;
  function randomize() {
    const pairs = theme.mode === "dark" ? [["#252b27", "#41412e"], ["#242638", "#40314b"], ["#203531", "#343c27"]] : [["#f1f1ed", "#f9edbd"], ["#ece8f6", "#d1dded"], ["#e5eddd", "#f1e4c5"], ["#f4dfd3", "#e9e1ec"], ["#dcebea", "#e8e5c7"], ["#ebdcf3", "#c9dce9"]];
    const [start, end] = pairs[Math.floor(Math.random() * pairs.length)];
    choose({ start, end });
  }

  return <>
    <div ref={picker} className={styles.gradientPicker} style={{ background: `linear-gradient(90deg, ${colors.start}, ${colors.end})` }}>
      <label className={styles.colorHandle} style={{ background: colors.start }}><span className={styles.srOnly}>First gradient color</span><input type="color" value={colors.start} onChange={event => setColors(current => ({ ...current, start: event.target.value }))} /></label>
      <label className={styles.colorHandle} style={{ background: colors.end }}><span className={styles.srOnly}>Second gradient color</span><input type="color" value={colors.end} onChange={event => setColors(current => ({ ...current, end: event.target.value }))} /></label>
    </div>
    <div className={styles.colorValues}><span>{colors.start}</span><span>{colors.end}</span></div>
    <div className={`${styles.panelActions} ${styles.gradientActions}`}>
      <button type="button" className={styles.panelButton} onClick={() => choose({ start: theme.mode === "dark" ? "#252b27" : defaultProfileTheme.start, end: theme.mode === "dark" ? "#41412e" : defaultProfileTheme.end })}><ArrowsClockwise size={14} aria-hidden="true" />Reset</button>
      <button type="button" className={styles.panelButton} onClick={randomize}><Shuffle size={14} aria-hidden="true" />Random</button>
      <button type="button" className={styles.panelButton} aria-label="Save gradient" title="Save gradient" disabled={!dirty} onClick={() => onChange({ ...theme, ...colors })}><Check size={15} aria-hidden="true" /></button>
      <button type="button" className={styles.panelButton} aria-label="Cancel gradient changes" title="Cancel gradient changes" disabled={!dirty} onClick={() => choose({ start: theme.start, end: theme.end })}><X size={15} aria-hidden="true" /></button>
    </div>
  </>;
}
