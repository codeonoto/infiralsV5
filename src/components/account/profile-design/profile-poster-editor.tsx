"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Dialog, Popover } from "radix-ui";
import { ArrowsOutCardinal, ArrowCounterClockwise, ArrowUp, ArrowDown, Check, Stack, X, LockSimple, LockSimpleOpen, DownloadSimple, Sun, Moon, ImageSquare, SlidersHorizontal, FileImage, Eye, EyeSlash, Shuffle, CaretDown } from "@phosphor-icons/react";
import { defaultPosterLayout, posterAppearance, randomPosterGradient, posterLayerDefaults, posterPosition, posterSocialSize, posterConnectionsSize, posterFavouritesSize, resolvePosterLayout, type PosterLayerId, type PosterLayer, type PosterLayout } from "@/lib/member-profile/poster-layout.mjs";
import { profileFetch } from "@/lib/member-profile/client";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import ProfilePosterScene, { ProfilePosterArtwork } from "./profile-poster-scene";
import { fitPosterTitle, profilePosterSnapshot } from "./profile-poster";
import { usePosterMusic } from "./use-poster-music";
import { profileCharacters } from "./profile-editor-model";
import { posterConnections } from "./profile-poster-connections";
import { posterSocialConnections } from "./profile-poster-socials";
import { posterLayerHasContent } from "./profile-poster-visibility";
import type { ProfilePreview } from "./profile-safe-preview";
import styles from "./profile-poster-editor.module.css";

type Props = {
  username: string; layout?: PosterLayout | null; dirty: boolean; busy?: boolean; disabled?: boolean; available?: boolean;
  onChange: (layout: PosterLayout | null) => void; onSave: () => void; onCancel: () => void;
};

export default function ProfilePosterEditor({ username, layout: value, dirty, busy = false, disabled = false, available = true, onChange, onSave, onCancel }: Props) {
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<ProfilePreview | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<PosterLayerId>("identity");
  const [tab, setTab] = useState<"layers" | "properties">("layers");
  const [font, setFont] = useState("");
  const [scale, setScale] = useState(.4);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const objectURL = useRef("");
  const drag = useRef<{ id: PosterLayerId; pointer: number; clientX: number; clientY: number; x: number; y: number; scale: number } | null>(null);
  const layout = useMemo(() => resolvePosterLayout(value), [value]);
  const layer = layout.layers.find(item => item.id === selected)!;
  const index = layout.layers.indexOf(layer);
  const publicPoster = useMemo(() => profile ? profilePosterSnapshot(profile, profile.characterURL ?? profileCharacters.find(item => item.id === profile.character?.galleryId)?.src ?? undefined) : null, [profile]);
  const poster = useMemo(() => publicPoster ? { ...publicPoster, posterLayout: layout } : null, [publicPoster, layout]);
  const music = usePosterMusic(open && !layout.layers.find(layer => layer.id === "music")!.hidden ? profile?.spotify ?? null : null);
  const hasPoster = Boolean(poster), displayName = poster?.displayName;
  const working = busy || exporting;
  const hasContent = (id: PosterLayerId) => Boolean(poster && posterLayerHasContent(poster, id));
  const readOnly = working || layer.locked || layer.hidden || !hasContent(selected);
  const appearance = posterAppearance(profile?.appearance ?? { mode: "light", start: "#f1f1ed", end: "#f9edbd" }, layout);
  const mode = appearance.mode;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void profileFetch<ProfilePreview>(`/public/${encodeURIComponent(username)}`, "GET", undefined, undefined, controller.signal).then(next => {
      if (!controller.signal.aborted) setProfile(next);
    }).catch(() => { if (!controller.signal.aborted) setError("Your saved profile could not be loaded. Try again."); });
    return () => controller.abort();
  }, [open, username, attempt]);

  useEffect(() => {
    if (!open || !hasPoster || !viewport.current) return;
    const node = viewport.current;
    const resize = () => {
      const style = getComputedStyle(node);
      setScale(Math.max(.01, Math.min((node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) / 900, (node.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / 1200)));
    };
    resize(); const observer = new ResizeObserver(resize); observer.observe(node);
    return () => observer.disconnect();
  }, [open, hasPoster]);

  useEffect(() => {
    if (!displayName) return;
    let cancelled = false;
    void document.fonts.ready.then(() => { if (!cancelled && artwork.current) fitPosterTitle(artwork.current); });
    return () => { cancelled = true; };
  }, [displayName, font]);
  useEffect(() => () => { if (objectURL.current) URL.revokeObjectURL(objectURL.current); }, []);

  const finishExport = useCallback((blob: Blob) => {
    if (objectURL.current) URL.revokeObjectURL(objectURL.current);
    objectURL.current = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = objectURL.current; link.download = `infirals-${username}-profile.png`; link.click();
    setExporting(false);
  }, [username]);
  const failExport = useCallback((message: string) => { setExportError(message); setExporting(false); }, []);

  function update(id: PosterLayerId, patch: Partial<PosterLayer>) {
    if (working) return;
    onChange({ ...layout, layers: layout.layers.map(item => item.id === id ? { ...item, ...patch, id } : item) });
  }
  function move(id: PosterLayerId, patch: Partial<Pick<PosterLayer, "x" | "y" | "rotation">>) {
    const item = layout.layers.find(item => item.id === id)!;
    if (item.locked || item.hidden || !hasContent(id)) return;
    update(id, posterPosition(id, patch.x ?? item.x, patch.y ?? item.y, patch.rotation ?? item.rotation));
  }
  function reorder(step: number) {
    if (readOnly) return;
    const next = index + step;
    if (next < 0 || next >= layout.layers.length) return;
    const layers = [...layout.layers]; [layers[index], layers[next]] = [layers[next], layers[index]];
    onChange({ ...layout, layers });
  }
  function startDrag(event: PointerEvent<HTMLButtonElement>, id: PosterLayerId) {
    const item = layout.layers.find(item => item.id === id)!;
    if (working || item.locked || item.hidden || !hasContent(id) || event.button !== 0) return;
    event.preventDefault(); setSelected(id);
    drag.current = { id, pointer: event.pointerId, clientX: event.clientX, clientY: event.clientY, x: item.x, y: item.y, scale };
    event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.focus({ preventScroll: true });
  }
  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.pointer !== event.pointerId) return;
    move(start.id, { x: start.x + (event.clientX - start.clientX) / start.scale, y: start.y + (event.clientY - start.clientY) / start.scale });
  }
  function endDrag() { drag.current = null; }

  return <Dialog.Root open={open} onOpenChange={next => {
    if (working && !next) return;
    setOpen(next); drag.current = null;
    if (next) { setProfile(null); setError(""); setExportError(""); setFont(trigger.current ? getComputedStyle(trigger.current).getPropertyValue("--font-profile-card").trim() : ""); }
  }}>
    <Dialog.Trigger asChild><button ref={trigger} type="button" disabled={disabled || !available} title={disabled ? "Save your profile details before arranging its image." : !available ? "Image layout editing is unavailable right now." : undefined}><ArrowsOutCardinal size={16} aria-hidden="true"/>Arrange download image</button></Dialog.Trigger>
    <Dialog.Portal><ProfileDialogOverlay/><ProfileDialogContent className={styles.dialog} style={{ "--font-profile-card": font || "Arial, Helvetica, sans-serif" } as CSSProperties}>
      <header className={styles.header}><span className={styles.documentIcon}><FileImage size={23} aria-hidden="true"/></span><div><Dialog.Title>Profile image studio</Dialog.Title><Dialog.Description>Arrange your cards. Make it yours.</Dialog.Description></div><span className={styles.fileName}>@{username} / profile.png</span><Dialog.Close disabled={working} aria-label="Close image arranger"><X size={19} aria-hidden="true"/></Dialog.Close></header>
      {!poster ? <div className={styles.loading} role="status">{error || "Loading your saved profile…"}{error && <button type="button" onClick={() => { setError(""); setAttempt(n => n + 1); }}>Try again</button>}</div> : <>
        <div className={styles.toolbar}><div><ImageSquare size={16} aria-hidden="true"/><span>2700 × 3600 <span className={styles.secondary}>px · PNG</span></span></div><div className={styles.theme} role="group" aria-label="Banner theme"><button type="button" aria-pressed={layout.theme === "inherit"} disabled={working} onClick={() => onChange({ ...layout, theme: "inherit" })}>Profile</button><button type="button" aria-pressed={layout.theme === "light"} disabled={working} onClick={() => onChange({ ...layout, theme: "light" })}><Sun size={15} aria-hidden="true"/>Light</button><button type="button" aria-pressed={layout.theme === "dark"} disabled={working} onClick={() => onChange({ ...layout, theme: "dark" })}><Moon size={15} aria-hidden="true"/>Dark</button></div><Popover.Root><Popover.Trigger asChild><button type="button" className={styles.gradientTrigger} disabled={working} aria-label="Poster gradient"><span style={{ background: `linear-gradient(120deg,${appearance.start},${appearance.end})` }}/><span>Gradient</span><CaretDown size={12} aria-hidden="true"/></button></Popover.Trigger><Popover.Portal><Popover.Content className={styles.gradientPanel} sideOffset={8} align="start" collisionPadding={12} style={{ fontFamily: font || "Arial, Helvetica, sans-serif" }} aria-label="Poster gradient settings"><div className={styles.gradientHeading}><strong>Poster gradient</strong><Popover.Close aria-label="Close gradient settings"><X size={15} aria-hidden="true"/></Popover.Close></div><p>{layout.gradient ? "Custom colors for this image." : "Using your public profile colors."}</p><div className={styles.gradientPreview} style={{ background: `linear-gradient(120deg,${appearance.start},${appearance.end})` }}/><div className={styles.gradientColors}>{(["start", "end"] as const).map(stop => <label key={stop}>{stop === "start" ? "First color" : "Second color"}<span><input type="color" aria-label={stop === "start" ? "First poster gradient color" : "Second poster gradient color"} value={appearance[stop]} disabled={working} onChange={event => onChange({ ...layout, gradient: { start: appearance.start, end: appearance.end, [stop]: event.target.value } })}/><output>{appearance[stop]}</output></span></label>)}</div><div className={styles.gradientActions}><button type="button" disabled={working || !layout.gradient} onClick={() => onChange({ ...layout, gradient: null })}><ArrowCounterClockwise size={13} aria-hidden="true"/>Use profile</button><button type="button" disabled={working} onClick={() => onChange({ ...layout, gradient: randomPosterGradient(mode, appearance) })}><Shuffle size={13} aria-hidden="true"/>Random</button></div></Popover.Content></Popover.Portal></Popover.Root><label className={styles.patternOpacity}>BG icons<input aria-label="Background icons opacity" type="range" min={0} max={100} step={1} value={layout.patternOpacity} disabled={working} onChange={event => onChange({ ...layout, patternOpacity: Number(event.target.value) })}/><output>{layout.patternOpacity}%</output></label><span className={styles.zoom}>Fit · {Math.round(scale * 100)}%</span></div>
        <div className={styles.body}>
          <div ref={viewport} className={styles.viewport}>
            <div className={styles.frame} style={{ width: 900 * scale, height: 1200 * scale }}>
              <div className={styles.canvas} style={{ transform: `scale(${scale})` }}>
                <div inert aria-hidden="true"><ProfilePosterArtwork ref={artwork} value={poster} font={font} metadata={music.metadata}/></div>
                {layout.layers.map((item, order) => {
                  if (item.hidden || !hasContent(item.id)) return null;
                  const spec = posterLayerDefaults[item.id];
                  const bounds = item.id === "favourites" ? posterFavouritesSize(poster.favourites.length) : item.id === "socials" ? posterSocialSize(posterSocialConnections(poster.connections).length) : item.id === "connections" ? posterConnectionsSize(posterConnections(poster.connections).length) : spec;
                  return <button type="button" key={item.id} data-poster-handle={item.id} className={styles.handle} aria-label={`Move ${spec.name}`} aria-pressed={selected === item.id} disabled={working || item.locked} style={{ left: item.x, top: item.y, width: bounds.width, height: bounds.height, transform: `rotate(${item.rotation}deg) scale(${item.scale ?? 1})`, zIndex: 5 + order }} onPointerDown={event => startDrag(event, item.id)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag} onKeyDown={event => {
                    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
                    if (!direction) return; event.preventDefault(); setSelected(item.id);
                    const step = event.shiftKey ? 10 : 1; move(item.id, { x: item.x + direction[0] * step, y: item.y + direction[1] * step });
                  }}/>;
                })}
              </div>
            </div>
          </div>
          <aside className={styles.controls} aria-label="Image layout controls" data-mobile-tab={tab}>
            <div className={styles.mobileTabs} role="group" aria-label="Studio panels"><button type="button" aria-pressed={tab === "layers"} onClick={() => setTab("layers")}><Stack size={15} aria-hidden="true"/>Layers</button><button type="button" aria-pressed={tab === "properties"} onClick={() => setTab("properties")}><SlidersHorizontal size={15} aria-hidden="true"/>Properties</button></div>
            <section className={styles.layers}><h3><Stack size={16} aria-hidden="true"/>Layers <span>Front → back</span></h3><div className={styles.layerList}>{[...layout.layers].reverse().map(item => <div key={item.id} data-selected={selected === item.id} data-hidden={item.hidden || !hasContent(item.id)} title={!hasContent(item.id) ? "Empty card · hidden automatically" : undefined}><button type="button" aria-label={`Select ${posterLayerDefaults[item.id].name} layer`} aria-pressed={selected === item.id} disabled={working} onClick={() => setSelected(item.id)}><span className={styles.layerThumb}>{item.id === "character" ? <UserArt/> : <ImageSquare size={15} aria-hidden="true"/>}</span>{posterLayerDefaults[item.id].name}</button><button type="button" className={styles.visibility} aria-label={`${item.hidden || !hasContent(item.id) ? "Show" : "Hide"} ${posterLayerDefaults[item.id].name} layer`} aria-pressed={!item.hidden && hasContent(item.id)} disabled={working || !hasContent(item.id)} onClick={() => update(item.id, { hidden: !item.hidden })}>{item.hidden || !hasContent(item.id) ? <EyeSlash size={15} aria-hidden="true"/> : <Eye size={15} aria-hidden="true"/>}</button><button type="button" className={styles.lock} aria-label={`${item.locked ? "Unlock" : "Lock"} ${posterLayerDefaults[item.id].name} layer`} aria-pressed={item.locked} disabled={working} onClick={() => update(item.id, { locked: !item.locked })}>{item.locked ? <LockSimple size={15} weight="fill" aria-hidden="true"/> : <LockSimpleOpen size={15} aria-hidden="true"/>}</button></div>)}</div></section>
            <section className={styles.adjust}><h3><SlidersHorizontal size={16} aria-hidden="true"/>{posterLayerDefaults[selected].name}{layer.locked && <LockSimple size={14} aria-label="Locked"/>}</h3>
              <div className={styles.order}><button type="button" disabled={readOnly || index === layout.layers.length - 1} onClick={() => reorder(1)}><ArrowUp size={15} aria-hidden="true"/>Move up</button><button type="button" disabled={readOnly || index === 0} onClick={() => reorder(-1)}><ArrowDown size={15} aria-hidden="true"/>Move down</button></div>
              <div className={styles.coordinates}><label>X <input aria-label="Horizontal position" type="number" step={1} value={layer.x} disabled={readOnly} onChange={event => { if (event.target.value && Number.isFinite(event.target.valueAsNumber)) move(selected, { x: event.target.valueAsNumber }); }}/></label><label>Y <input aria-label="Vertical position" type="number" step={1} value={layer.y} disabled={readOnly} onChange={event => { if (event.target.value && Number.isFinite(event.target.valueAsNumber)) move(selected, { y: event.target.valueAsNumber }); }}/></label></div>
              <label className={styles.range}>Rotation <output>{layer.rotation}°</output><input aria-label="Card rotation" type="range" min={-45} max={45} step={1} value={layer.rotation} disabled={readOnly} onChange={event => move(selected, { rotation: Number(event.target.value) })}/></label>
              <label className={styles.range}>Size <output>{Math.round((layer.scale ?? 1) * 100)}%</output><input aria-label="Layer size" type="range" min={60} max={140} step={1} value={Math.round((layer.scale ?? 1) * 100)} disabled={readOnly} onChange={event => update(selected, { scale: Number(event.target.value) / 100 })}/></label>
              <label className={styles.range}>Card background <output>{layer.opacity}%</output><input aria-label="Card background opacity" type="range" min={0} max={100} step={1} value={layer.opacity} disabled={readOnly || selected === "character"} onChange={event => update(selected, { opacity: Number(event.target.value) })}/></label>
              <button type="button" className={styles.resetCard} disabled={readOnly} onClick={() => { const { x, y, rotation } = posterLayerDefaults[selected]; move(selected, { x, y, rotation }); }}><ArrowCounterClockwise size={14} aria-hidden="true"/>Reset position</button>
              <p>{!hasContent(selected) ? "Empty cards are hidden. Add data to your public profile to show this card." : layer.hidden ? "Show this layer to edit it." : layer.locked ? "Unlock this layer to edit it." : "Drag a card to move it. Arrow keys: 1 px. Shift: 10 px."}</p>
            </section>
          </aside>
        </div>
        <footer className={styles.footer}><div><button type="button" className={styles.resetAll} disabled={working} onClick={() => onChange(defaultPosterLayout())}><ArrowCounterClockwise size={16} aria-hidden="true"/><span>Reset all</span></button><span role="status">{exportError || music.error || (exporting ? "Rendering PNG…" : music.loading ? "Loading music…" : busy ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved")}</span>{music.error && <button type="button" onClick={music.retry}>Retry music</button>}</div><div><button type="button" disabled={working || !dirty} onClick={onCancel}>Discard</button><button type="button" disabled={working || music.loading || Boolean(music.error)} onClick={() => { setExportError(""); setExporting(true); }}><DownloadSimple size={16} aria-hidden="true"/>{exporting ? "Exporting…" : "Export PNG"}</button><button type="button" className={styles.save} disabled={working || !dirty} onClick={onSave}><Check size={16} aria-hidden="true"/>Save layout</button></div></footer>
        {exporting && <ProfilePosterScene value={poster} font={font} currentMusic={music.metadata} onReady={finishExport} onError={failExport}/>}
      </>}
    </ProfileDialogContent></Dialog.Portal>
  </Dialog.Root>;
}
function UserArt() { return <ArrowsOutCardinal size={15} aria-hidden="true"/>; }
