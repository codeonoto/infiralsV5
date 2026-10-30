"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DownloadSimpleIcon, MoonIcon, SunIcon, XIcon } from "@phosphor-icons/react";
import { esportsAccentPresets, normalizeEsportsAccent, parseEsportsAccent, type EsportsAccent, type EsportsColorMode } from "@/lib/esports/accent-color";
import { posterFontCSS } from "@/lib/esports/poster-fonts";
import { esportsDefault, esportsDefaultDisplay } from "./hub-fonts";
import { PosterFrame } from "./poster-frame";
import { StagePoster, type StagePosterData } from "./stage-poster";
import base from "./standings-poster.module.css";
import s from "./stage-poster-download.module.css";

function fileSlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const noopSubscribe = () => () => undefined;
const isClient = () => true;
const isServer = () => false;

/**
 * Stage field poster download with its own light/dark and accent choice, so a
 * stage section without page-level colour controls can still export a poster.
 */
export function StagePosterDownload({ data, defaultAccent }: { data: StagePosterData; defaultAccent: EsportsAccent }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Portal keeps page-level element selectors from restyling the dialog chrome.
  const mounted = useSyncExternalStore(noopSubscribe, isClient, isServer);
  const [mode, setMode] = useState<EsportsColorMode>("light");
  const [accent, setAccent] = useState<EsportsAccent>(defaultAccent);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function openDialog() {
    setMode("light");
    setAccent(normalizeEsportsAccent(defaultAccent));
    setDraft(null);
    setInvalid(false);
    setError("");
    dialog.current?.showModal();
  }

  function pickColor(color: EsportsAccent) {
    setDraft(null);
    setInvalid(false);
    setAccent(color);
  }

  function applyHex() {
    const color = parseEsportsAccent(draft ?? accent);
    if (!color) { setInvalid(true); return; }
    pickColor(color);
  }

  async function download() {
    if (busy) return;
    setBusy(true);
    setError("");
    let mount: HTMLDivElement | undefined;
    try {
      const { createRoot } = await import("react-dom/client");
      const { flushSync } = await import("react-dom");
      const { toBlob } = await import("html-to-image");
      const fontEmbedCSS = await posterFontCSS();
      const outlineResponse = await fetch("/assets/esports/posters/battle-outline-overlay-v6.webp");
      if (!outlineResponse.ok) throw new Error("Artwork unavailable");
      const outline = await outlineResponse.blob();
      const outlineUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Artwork could not be read"));
        reader.readAsDataURL(outline);
      });
      mount = document.createElement("div");
      mount.className = `${esportsDefault.variable} ${esportsDefaultDisplay.variable}`;
      mount.style.cssText = "position:fixed;left:-12000px;top:0;width:1080px;--poster-scale:1;pointer-events:none";
      document.body.append(mount);
      mount.style.setProperty("--poster-outline", `url("${outlineUrl}")`);
      mount.style.setProperty("--font-esports-default-display", '"Infirals Poster Display"');
      mount.style.setProperty("--font-esports-default", '"Infirals Poster UI"');
      mount.style.setProperty("--font-body", '"Infirals Poster Body"');
      mount.style.fontFamily = '"Infirals Poster Body",Arial,sans-serif';
      const root = createRoot(mount);
      try {
        flushSync(() => root.render(<><style>{fontEmbedCSS}</style><StagePoster data={data} mode={mode} accent={accent} /></>));
        await Promise.all([
          document.fonts.load('400 132px "Infirals Poster Display"'),
          document.fonts.load('400 20px "Infirals Poster UI"'),
          document.fonts.load('400 16px "Infirals Poster Body"'),
        ]);
        await Promise.all(Array.from(mount.querySelectorAll("img")).map(image => { image.loading = "eager"; return image.decode().catch(() => undefined); }));
        const poster = mount.querySelector<HTMLElement>("[data-poster-format]");
        if (!poster) throw new Error("Poster not rendered");
        const blob = await toBlob(poster, { width: 1080, height: 1350, pixelRatio: 1, cacheBust: false, fontEmbedCSS });
        if (!blob) throw new Error("Export failed");
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${fileSlug(data.event)}-${fileSlug(data.stage)}-stage-poster.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        dialog.current?.close();
      } finally {
        root.unmount();
      }
    } catch {
      setError("Could not download the poster. Please try again.");
    } finally {
      mount?.remove();
      setBusy(false);
    }
  }

  const custom = !esportsAccentPresets.some(preset => preset.color === accent);
  return <>
    <button type="button" className={s.trigger} onClick={openDialog}><DownloadSimpleIcon size={18} aria-hidden="true" />Download stage poster</button>
    {mounted && createPortal(<dialog ref={dialog} className={s.dialog} aria-labelledby="stage-poster-dialog-title" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={s.head}><h2 className={s.title} id="stage-poster-dialog-title">Download stage poster</h2><button type="button" className={s.close} aria-label="Close poster settings" onClick={() => dialog.current?.close()}><XIcon size={20} aria-hidden="true" /></button></div>
      <div className={s.body}>
        <div className={s.preview}>
          <div className={s.screen}><PosterFrame className={base.frame}><StagePoster data={data} mode={mode} accent={accent} /></PosterFrame></div>
          <p className={s.previewNote}>{data.event} · {data.stage} · {data.teams.length} teams · 1080 × 1350 px</p>
        </div>
        <div className={s.controls}>
          <div className={s.group}><p className={s.legend}>Appearance</p><div className={s.modes} role="group" aria-label="Poster appearance">
            <button type="button" aria-pressed={mode === "light"} onClick={() => setMode("light")}><SunIcon size={18} aria-hidden="true" />Light</button>
            <button type="button" aria-pressed={mode === "dark"} onClick={() => setMode("dark")}><MoonIcon size={18} aria-hidden="true" />Dark</button>
          </div></div>
          <div className={s.group}><p className={s.legend}>Accent color</p>
            <div className={s.colors} role="group" aria-label="Poster accent color">
              {esportsAccentPresets.map(preset => <button key={preset.color} type="button" className={s.color} aria-label={`${preset.name} accent`} aria-pressed={accent === preset.color} title={`${preset.name} · ${preset.color}`} onClick={() => pickColor(preset.color)}><span style={{ backgroundColor: preset.color }} aria-hidden="true" /></button>)}
            </div>
            <div className={s.custom} data-selected={custom || undefined}>
              <input type="color" aria-label="Pick a custom accent color" value={accent} onChange={event => pickColor(normalizeEsportsAccent(event.target.value))} />
              <label className={s.hex}><span>Custom color</span><input type="text" aria-label="Custom accent hex code" aria-invalid={invalid} value={draft ?? accent} maxLength={7} autoComplete="off" spellCheck={false} onChange={event => { setDraft(event.target.value); setInvalid(false); }} onBlur={applyHex} onKeyDown={event => {
                if (event.key === "Enter") { event.preventDefault(); applyHex(); }
                if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setDraft(null); setInvalid(false); }
              }} /></label>
            </div>
            {invalid && <p className={s.colorError} role="status">Use #RGB or #RRGGBB.</p>}
          </div>
        </div>
      </div>
      {error && <p className={s.error} role="alert">{error}</p>}
      <div className={s.footer}><button type="button" onClick={() => dialog.current?.close()}>Cancel</button><button type="button" className={s.primary} disabled={busy} onClick={download}><DownloadSimpleIcon size={18} aria-hidden="true" />{busy ? "Preparing poster…" : "Download PNG"}</button></div>
    </dialog>, document.body)}
  </>;
}
