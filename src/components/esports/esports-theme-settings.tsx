"use client";

import { PaletteIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState } from "react";
import { esportsAccentPresets, parseEsportsAccent, type EsportsAccent } from "@/lib/esports/accent-color";
import s from "./esports-theme-settings.module.css";

export function EsportsThemeSettings({ accent, onChange }: {
  accent: EsportsAccent;
  onChange: (color: EsportsAccent) => void;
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
  }, [accent,onChange]);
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
      <div className={s.settingLabel}><PaletteIcon size={15} aria-hidden="true" /><span>Accent color</span><label className={s.hexField}><span className={s.srOnly}>Custom accent hex code</span><input type="text" aria-label="Custom accent hex code" value={draft ?? accent} maxLength={7} autoComplete="off" spellCheck={false} aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined} onChange={event => { setDraft(event.target.value); setInvalid(false); }} onBlur={applyHex} onKeyDown={event => {
          if (event.key === "Enter") { event.preventDefault(); applyHex(); }
          if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setDraft(null); setInvalid(false); }
        }} /></label></div>
      <div className={s.colors} role="group" aria-label="Accent color">
        {esportsAccentPresets.map(preset => <button key={preset.color} type="button" className={s.color} aria-label={`${preset.name} accent`} aria-pressed={accent === preset.color} title={`${preset.name} · ${preset.color}`} onClick={() => selectColor(preset.color)}>
          <span className={s.circle} style={{ backgroundColor: preset.color }} aria-hidden="true" />
        </button>)}
        <label className={s.customPicker} data-selected={custom || undefined}><span className={s.customSwatch} style={{backgroundColor:accent}} aria-hidden="true"/><span>Custom color</span><input ref={picker} type="color" aria-label="Choose custom accent color" defaultValue={accent} onInput={event => { setDraft(event.currentTarget.value.toUpperCase()); setInvalid(false); }} onBlur={() => setDraft(null)} /></label>
      </div>
      {invalid && <p className={s.colorError} id={errorId} role="status">Use #RGB or #RRGGBB.</p>}
  </section>;
}
