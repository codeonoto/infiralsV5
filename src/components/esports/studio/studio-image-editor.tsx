"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowsOutCardinalIcon, ArrowCounterClockwiseIcon, CrosshairIcon, GridFourIcon, ImageIcon, LinkSimpleIcon, MinusIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import { studioImageViews, studioImageDefaults, studioImagePlacement, studioImageBackgrounds, type StudioImageKind, type StudioArtwork, type StudioImageSettings, type StudioImageView } from "@/lib/esports/studio-artwork";
import { StudioEditorButton, StudioEditorField, StudioEditorNotice, StudioFilePicker } from "./studio-editor-ui";
import { StudioDialog } from "./studio-dialog";
import styles from "./studio-image-editor.module.css";
import s from "./studio.module.css";

const maxImageBytes = 8 * 1024 * 1024;
const imageTypes = ["image/png", "image/jpeg", "image/webp"];
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
type Dimensions = { width: number; height: number };

async function editableFile(blob: Blob) {
  if (!blob.type.includes("svg")) return new File([blob], "original", { type: blob.type });
  const src = URL.createObjectURL(blob);
  try {
    const image = new window.Image();
    image.src = src;
    await image.decode();
    const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("The image editor is unavailable.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const raster = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value
      ? resolve(value) : reject(Error("Upload this image again to adjust it.")), "image/png"));
    return new File([raster], "original.png", { type: "image/png" });
  } finally {
    URL.revokeObjectURL(src);
  }
}

async function readImageLink(url: URL, local = false) {
  const response = await fetch(url, { credentials: local ? "same-origin" : "omit", referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(20000) });
  const type = response.headers.get("content-type")?.split(";")[0] ?? "";
  if (!response.ok || !response.body || !(imageTypes.includes(type) || local && type === "image/svg+xml")) {
    throw Error("Use a direct link to a PNG, JPG or WebP image.");
  }
  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let bytes = 0;
  try {
    if (Number(response.headers.get("content-length")) > maxImageBytes) throw Error("Choose an image under 8 MB.");
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxImageBytes) throw Error("Choose an image under 8 MB.");
      chunks.push(value.slice());
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return editableFile(new Blob(chunks, { type }));
}

function ImageCanvas({ src, dimensions, view, settings }: {
  src: string; dimensions: Dimensions; view: StudioImageView; settings: StudioImageSettings;
}) {
  const placement = studioImagePlacement(dimensions, view, settings);
  return <span className={s.imageCanvas} style={{ aspectRatio: `${view.width}/${view.height}`, background: studioImageBackgrounds[settings.background] }}>
    <Image src={src} alt="" draggable={false} width={dimensions.width} height={dimensions.height} unoptimized
      style={{ width: `${placement.width / view.width * 100}%`, height: `${placement.height / view.height * 100}%`,
        left: `${placement.left / view.width * 100}%`, top: `${placement.top / view.height * 100}%` }}/>
  </span>;
}

const sliders = [
  { key: "zoom", label: "Zoom", min: 25, max: 400 },
  { key: "x", label: "Horizontal position", min: -100, max: 100 },
  { key: "y", label: "Vertical position", min: -100, max: 100 },
] as const;

export function StudioImageField({ label, eventId, game, value, onChange, background, kind = "logo", artwork, disabled }: {
  label: string; eventId: string; game?: string; value?: string; background?: string; kind?: StudioImageKind;
  artwork?: StudioArtwork; disabled?: boolean; onChange: (src: string, artwork?: StudioArtwork, variants?: Record<string, string>) => void;
}) {
  const [field, setField] = useState<HTMLDivElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const drag = useRef<{ x: number; y: number; clientX: number; clientY: number; width: number; height: number } | null>(null);
  const [candidate, setCandidate] = useState<{ file: File; src: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [dimensions, setDimensions] = useState<Dimensions | null>(null);
  const [grid, setGrid] = useState(false);
  const views = studioImageViews[kind];
  const [active, setActive] = useState(views[0].id);
  const [settings, setSettings] = useState<Record<string, StudioImageSettings>>({});
  const view = views.find(item => item.id === active) ?? views[0];
  const current = settings[view.id] ?? studioImageDefaults(kind);
  const container = field?.closest<HTMLElement>("[data-studio-body]");
  const nested = Boolean(field?.closest('[role="dialog"]'));
  const locked = disabled || busy || loading;

  useEffect(() => () => { if (candidate) URL.revokeObjectURL(candidate.src); }, [candidate]);

  function open(file: File, existing = false) {
    if (file.size > maxImageBytes) { notify.error("Choose an image under 8 MB."); return; }
    if (!imageTypes.includes(file.type)) { notify.error("Choose a still PNG, JPG or WebP image."); return; }
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActive(views[0].id);
    setDimensions(null);
    setError("");
    setSettings(Object.fromEntries(views.map(item => [item.id, existing && artwork?.views[item.id]
      ? { ...artwork.views[item.id] }
      : { ...studioImageDefaults(kind), background: existing && background && background !== "transparent"
        ? background.includes("fff") || background.includes("f4f0") ? "light" : "dark" : "none" }])));
    setCandidate({ file, src: URL.createObjectURL(file) });
  }

  async function loadSource(entered: string, existing = false) {
    setLoading(true);
    setError("");
    try {
      const sameSite = entered.startsWith("/") && !entered.startsWith("//") && !entered.includes("\\");
      let source: URL;
      try { source = new URL(entered, existing && sameSite ? window.location.origin : undefined); }
      catch { throw Error("Enter a direct HTTPS image link."); }
      const local = sameSite && source.origin === window.location.origin;
      if ((!local && source.protocol !== "https:") || source.username || source.password) throw Error("Enter a direct HTTPS image link.");
      const file = await readImageLink(source, local);
      setLinkOpen(false);
      setUrl("");
      open(file, existing);
    } catch (failure) {
      const message = failure instanceof TypeError
        ? "This host blocks the image download. Download the file and use Upload image."
        : failure instanceof Error ? failure.message : "The image could not be loaded.";
      if (existing) notify.error(message);
      else setError(message);
    } finally {
      setLoading(false);
    }
  }

  const update = (changes: Partial<StudioImageSettings>) => setSettings(previous =>
    ({ ...previous, [view.id]: { ...(previous[view.id] ?? studioImageDefaults(kind)), ...changes } }));
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!dimensions || locked || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    drag.current = { x: current.x, y: current.y, clientX: event.clientX, clientY: event.clientY, width: rect.width, height: rect.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start) return;
    update({ x: clamp(start.x + (event.clientX - start.clientX) / start.width * 100, -100, 100),
      y: clamp(start.y + (event.clientY - start.clientY) / start.height * 100, -100, 100) });
  }
  async function save() {
    if (!candidate || !dimensions || locked) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("image", candidate.file);
      form.set("adjustments", JSON.stringify({ kind, views: settings }));
      const query = new URLSearchParams({ event: eventId, ...(game ? { game } : {}) });
      const response = await fetch(`/api/admin/esports/media?${query}`, { method: "POST", body: form, signal: AbortSignal.timeout(60000) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      onChange(result.src, { source: result.source, views: settings }, result.variants);
      setCandidate(null);
      notify.success(`${label} added to the draft.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The image could not be saved.");
    } finally {
      setBusy(false);
    }
  }
  function zoomBy(step: number) { update({ zoom: clamp(current.zoom + step, .25, 4) }); }

  return <div className={styles.field} data-image-kind={kind} ref={setField}>
    <strong>{label}</strong>
    <div className={styles.picker}>
      <div className={styles.thumbnail}>{value
        ? <Image src={value} style={{ background }} alt={label} width={120} height={90} unoptimized/>
        : <ImageIcon size={26} aria-hidden="true"/>}</div>
      <div className={styles.actions}>
        <StudioFilePicker label={`Upload ${label}`} accept={imageTypes.join(",")} disabled={locked} onFile={open}/>
        <StudioEditorButton disabled={locked} onClick={() => { setError(""); setLinkOpen(true); }}>
          <LinkSimpleIcon size={16} aria-hidden="true"/>Add from URL
        </StudioEditorButton>
        {value && <>
          <StudioEditorButton disabled={locked} onClick={() => void loadSource(artwork?.source ?? value, true)}>
            <ArrowsOutCardinalIcon size={16} aria-hidden="true"/>{loading ? "Loading image…" : "Adjust image"}
          </StudioEditorButton>
          <StudioEditorButton disabled={locked} emphasis="danger" iconOnly aria-label={`Remove ${label}`} tooltip="Remove image" onClick={() => onChange("")}>
            <XIcon size={16} aria-hidden="true"/>
          </StudioEditorButton>
        </>}
      </div>
    </div>
    {linkOpen && <StudioDialog title={`Add ${label.toLowerCase()} from URL`} container={container} layer={nested ? "nested" : "base"}
      onClose={() => { if (!loading) setLinkOpen(false); }} applyLabel={loading ? "Loading image…" : "Open image"}
      disabled={locked || !url.trim()} onApply={() => void loadSource(url.trim())} compact>
      <StudioEditorField label="Image URL" hint="Use a direct HTTPS link to a PNG, JPG or WebP under 8 MB.">
        <input type="url" value={url} disabled={loading} onChange={event => setUrl(event.target.value)} placeholder="https://"/>
      </StudioEditorField>
      {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
    </StudioDialog>}
    <Dialog.Root open={Boolean(candidate)} onOpenChange={visible => { if (!visible && !busy) setCandidate(null); }}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className={s.newOverlay} data-dialog-layer={nested ? "nested" : "base"}/>
        <Dialog.Content className={s.imageDialog} data-dialog-layer={nested ? "nested" : "base"} aria-describedby={undefined}
          onCloseAutoFocus={event => {
            if (!opener.current?.isConnected) return;
            event.preventDefault();
            opener.current.focus({ preventScroll: true });
          }}>
          <header className={s.creationHeader}>
            <Dialog.Title>Adjust {label.toLowerCase()}</Dialog.Title>
            <Dialog.Close asChild><StudioEditorButton iconOnly disabled={busy} aria-label="Close image editor"><XIcon size={19} aria-hidden="true"/></StudioEditorButton></Dialog.Close>
          </header>
          {candidate && <div className={styles.workspace} data-esports-scroll-theme="">
            <div className={styles.preview}>
              <div className={styles.toolbar}>
                <strong>{view.label} · {view.width} × {view.height}</strong>
                <div className={styles.actions}>
                  <StudioEditorButton iconOnly aria-label="Zoom out" disabled={locked} onClick={() => zoomBy(-.1)}><MinusIcon size={16} aria-hidden="true"/></StudioEditorButton>
                  <StudioEditorButton iconOnly aria-label="Zoom in" disabled={locked} onClick={() => zoomBy(.1)}><PlusIcon size={16} aria-hidden="true"/></StudioEditorButton>
                  <StudioEditorButton iconOnly aria-label="Center image" disabled={locked} onClick={() => update({ x: 0, y: 0 })}><CrosshairIcon size={16} aria-hidden="true"/></StudioEditorButton>
                  <StudioEditorButton iconOnly aria-label="Show crop grid" aria-pressed={grid} onClick={() => setGrid(value => !value)}><GridFourIcon size={16} aria-hidden="true"/></StudioEditorButton>
                </div>
              </div>
              <div className={styles.canvasArea}>
                <div className={s.imageDragArea} style={{ width: `min(100%,${Math.round(340 * view.width / view.height)}px)` }}
                  role="group" aria-label="Image position. Drag or use arrow keys." tabIndex={0}
                  onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }}
                  onKeyDown={event => {
                    const axis = { ArrowLeft: ["x", -1], ArrowRight: ["x", 1], ArrowUp: ["y", -1], ArrowDown: ["y", 1] } as const;
                    const delta = axis[event.key as keyof typeof axis];
                    if (!delta || locked) return;
                    event.preventDefault();
                    update({ [delta[0]]: clamp(current[delta[0]] + delta[1] * (event.shiftKey ? 5 : 1), -100, 100) });
                  }}>
                  {dimensions && <ImageCanvas src={candidate.src} dimensions={dimensions} view={view} settings={current}/>}
                  {grid && <span className={styles.cropGrid} aria-hidden="true"/>}
                  <Image className={s.imageProbe} src={candidate.src} alt="" width={1} height={1} unoptimized
                    onLoad={event => setDimensions({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                    onError={() => setError("This image could not be opened. Choose another file.")}/>
                </div>
              </div>
              {dimensions && views.length > 1 && <div className={styles.viewChoices} role="group" aria-label="Artwork placements">
                {views.map(item => <StudioEditorButton key={item.id} aria-pressed={active === item.id} onClick={() => setActive(item.id)}>
                  <span className={styles.viewOption}>
                    <ImageCanvas src={candidate.src} dimensions={dimensions} view={item} settings={settings[item.id] ?? studioImageDefaults(kind)}/>
                    {item.label}
                  </span>
                </StudioEditorButton>)}
              </div>}
            </div>
            <div className={styles.controls}>
              <section><h3>Frame fit</h3><div className={styles.actions} role="group" aria-label="Frame fit">
                <StudioEditorButton aria-pressed={current.fit === "contain"} disabled={locked} onClick={() => update({ fit: "contain" })}>Fit</StudioEditorButton>
                <StudioEditorButton aria-pressed={current.fit === "cover"} disabled={locked} onClick={() => update({ fit: "cover" })}>Fill</StudioEditorButton>
              </div></section>
              <section><h3>Scale & position</h3>
                {sliders.map(({ key, label, min, max }) => {
                  const value = Math.round(current[key] * (key === "zoom" ? 100 : 1));
                  const set = (next: number) => update({ [key]: clamp(next, min, max) / (key === "zoom" ? 100 : 1) });
                  return <div key={key} className={styles.adjustment}>
                    <label>{label}<input type="range" min={min} max={max} value={value} disabled={locked} onChange={event => set(event.target.valueAsNumber)}/></label>
                    <input type="number" min={min} max={max} value={value} aria-label={`${label} percent`} disabled={locked}
                      onChange={event => { if (Number.isFinite(event.target.valueAsNumber)) set(event.target.valueAsNumber); }}/>
                  </div>;
                })}
              </section>
              <section><h3>Background</h3><div className={styles.actions} role="group" aria-label="Artwork background">
                {(["none", "light", "dark"] as const).map(tone => <StudioEditorButton key={tone}
                  disabled={locked} aria-pressed={current.background === tone} onClick={() => update({ background: tone })}>
                  {{ none: "Transparent", light: "Light", dark: "Dark" }[tone]}
                </StudioEditorButton>)}
              </div></section>
              <StudioEditorButton disabled={locked} onClick={() => update(studioImageDefaults(kind))}>
                <ArrowCounterClockwiseIcon size={16} aria-hidden="true"/>Reset {view.label.toLowerCase()}
              </StudioEditorButton>
              {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
            </div>
          </div>}
          <footer className={s.creationFooter}>
            <Dialog.Close asChild><StudioEditorButton disabled={busy}>Cancel</StudioEditorButton></Dialog.Close>
            <StudioEditorButton emphasis="primary" disabled={locked || !dimensions} onClick={() => void save()}>{busy ? "Saving…" : "Apply image"}</StudioEditorButton>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </div>;
}
