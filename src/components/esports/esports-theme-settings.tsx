"use client";

import { DesktopIcon, MoonIcon, PaletteIcon, SunIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState } from "react";
import { esportsAccentPresets, parseEsportsAccent, type EsportsAccent } from "@/lib/esports/accent-color";
import type { EsportsColorMode, EsportsColorModePreference } from "@/lib/esports/accent-color";
import s from "./esports-theme-settings.module.css";
import rail from "./esports-sidebar.module.css";

export function EsportsThemeSettings({ accent, onChange, collapsed, onExpand, colorMode, colorModePreference, onColorModeChange }: {
  accent: EsportsAccent;
  onChange: (color: EsportsAccent) => void;
  collapsed: boolean;
  onExpand: () => void;
  colorMode: EsportsColorMode;
  colorModePreference: EsportsColorModePreference;
  onColorModeChange: (mode: EsportsColorModePreference) => void;
}) {
  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = picker.current;
    if (!input) return;
    input.value = accent;
    // Native change fires when the choice is finished; React onChange fires
    // on every drag sample and would rerender the whole event page.
    const commit = () => {
      const color = parseEsportsAccent(input.value);
      if (!color) return;
      setDraft(null);
      setInvalid(false);
      if (color !== accent) onChange(color);
    };
    input.addEventListener("change",commit);
    return () => input.removeEventListener("change",commit);
  }, [accent,onChange,collapsed]);
  const custom = !esportsAccentPresets.some(preset => preset.color === accent);
  function selectColor(color: EsportsAccent) {
    setDraft(null);
    setInvalid(false);
    if (color !== accent) onChange(color);
  }
  function applyHex() {
    const color = parseEsportsAccent(draft ?? accent);
    if (!color) { setInvalid(true); return; }
    selectColor(color);
  }
  return <section className={s.settings} aria-label="Appearance settings">
    {collapsed ? <>
      <button type="button" className={s.compact} onClick={onExpand} aria-label="Open appearance settings" title="Accent color"><PaletteIcon size={18} aria-hidden="true" /><span style={{ backgroundColor: accent }} aria-hidden="true" /></button>
      <button type="button" className={s.compact} onClick={() => onColorModeChange(colorMode === "light" ? "dark" : "light")} aria-label={`Switch to ${colorMode === "light" ? "dark" : "light"} mode`} title={`Switch to ${colorMode === "light" ? "dark" : "light"} mode`}>{colorMode === "light" ? <MoonIcon size={18} aria-hidden="true" /> : <SunIcon size={18} aria-hidden="true" />}</button>
    </> : <>
      <div className={rail.platformHeading}><span className={rail.platformIcon}><PaletteIcon size={16} aria-hidden="true" /></span><span>Accent color</span></div>
      <div className={s.colors} role="group" aria-label="Accent color">
        {esportsAccentPresets.map(preset => <button key={preset.color} type="button" className={s.color} aria-label={`${preset.name} accent`} aria-pressed={accent === preset.color} title={`${preset.name} · ${preset.color}`} onClick={() => selectColor(preset.color)}>
          <span className={s.circle} style={{ backgroundColor: preset.color }} aria-hidden="true" />
        </button>)}
      </div>
      <div className={s.customColor} data-selected={custom || undefined}>
        <label className={s.customPicker}><input ref={picker} type="color" aria-label="Choose custom accent color" defaultValue={accent} onInput={event => { setDraft(event.currentTarget.value.toUpperCase()); setInvalid(false); }} onBlur={() => setDraft(null)} /></label>
        <label className={s.hexField}><span>Custom color</span><input type="text" aria-label="Custom accent hex code" value={draft ?? accent} maxLength={7} autoComplete="off" spellCheck={false} aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined} onChange={event => { setDraft(event.target.value); setInvalid(false); }} onBlur={applyHex} onKeyDown={event => {
          if (event.key === "Enter") { event.preventDefault(); applyHex(); }
          if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setDraft(null); setInvalid(false); }
        }} /></label>
      </div>
      {invalid && <p className={s.colorError} id={errorId} role="status">Use #RGB or #RRGGBB.</p>}
      <div className={`${rail.platformHeading} ${s.modeHeading}`}><span className={rail.platformIcon}><SunIcon size={16} aria-hidden="true" /></span><span>Appearance</span></div>
      <div className={s.modes} role="group" aria-label="Color mode">
        <button type="button" aria-label="Use system theme" title="System" aria-pressed={colorModePreference === "system"} onClick={() => onColorModeChange("system")}><DesktopIcon size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Use light theme" title="Light" aria-pressed={colorModePreference === "light"} onClick={() => onColorModeChange("light")}><SunIcon size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Use dark theme" title="Dark" aria-pressed={colorModePreference === "dark"} onClick={() => onColorModeChange("dark")}><MoonIcon size={18} aria-hidden="true" /></button>
      </div>
    </>}
  </section>;
}
