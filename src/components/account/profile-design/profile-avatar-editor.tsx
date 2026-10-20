"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { ArrowsClockwise, Minus, Plus, UploadSimple, X } from "@phosphor-icons/react";
import { imageCrop } from "./profile-image-crop";
import { profileToast } from "./profile-toast";
import { ProfileClientError, type UploadProgress } from "@/lib/member-profile/client";
import styles from "./profile-identity-dialog.module.css";
import { useProfileRuntime } from "./profile-runtime";
import { ProfileActionButton } from "./profile-action-button";

export function ProfileAvatarEditor(props: { onChange: (value: string) => void; hasPhoto?: boolean }) { return <ProfileImageEditor {...props} />; }

export function ProfileImageEditor({ onChange, hasPhoto = false, kind = "avatar", label }: { onChange: (value: string) => void; hasPhoto?: boolean; kind?: "avatar" | "character"; label?: string }) {
  const isCharacter = kind === "character";
  const noun = isCharacter ? "character" : "photo";
  const [ratioChoice, setRatioChoice] = useState("9:16");
  const runtime = useProfileRuntime();
  const applying = useRef(false);
  const originalFile = useRef<File | null>(null);
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("");
  const [dimensions, setDimensions] = useState({ width: 1, height: 1 });
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(.5);
  const [y, setY] = useState(.5);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  function uploadProgress(value:UploadProgress) { setStatus(value.phase === "uploading" ? `Uploading ${noun}…` : `Validating ${noun} and running safety checks…`); setProgress(value.phase === "uploading" && value.total ? Math.round(value.loaded/value.total*100) : null); }
  const sourceRef = useRef("");
  const request = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const cropRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; startX: number; startY: number; x: number; y: number } | null>(null);
  useEffect(() => {
    const element = cropRef.current; if (!element || !source || !open || status) return;
    function wheel(event: WheelEvent) { event.preventDefault(); setZoom(value => Math.min(3, Math.max(1, value * Math.exp(-event.deltaY * .002)))); }
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [source, open, status]);
  useEffect(() => () => { request.current++; if (sourceRef.current) URL.revokeObjectURL(sourceRef.current); }, []);
  function close() { request.current++; setOpen(false); setStatus(""); setSource(""); if (sourceRef.current) URL.revokeObjectURL(sourceRef.current); sourceRef.current = ""; }
  async function read(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    originalFile.current = file;
    const current = ++request.current;  setSource(""); setStatus("Reading image…");
    const formats = isCharacter ? ["image/png", "image/webp"] : ["image/jpeg", "image/png", "image/webp"];
    const maxMB = isCharacter ? 15 : 10;
    if (!formats.includes(file.type) || file.size > maxMB * 1024 * 1024) { setStatus(""); profileToast.error(isCharacter ? "Choose a PNG or WebP character under 15 MB." : "Choose a JPG, PNG or WebP photo under 10 MB."); return; }
    const url = URL.createObjectURL(file);
    try {
      const image = new window.Image(); image.src = url; await image.decode();
      if (current !== request.current) { URL.revokeObjectURL(url); return; }
      if (image.naturalWidth > 10000 || image.naturalHeight > 10000 || image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error();
      if (sourceRef.current) URL.revokeObjectURL(sourceRef.current); sourceRef.current = url;
      setDimensions({ width: image.naturalWidth, height: image.naturalHeight }); setSource(url); setZoom(1); setX(.5); setY(.5); setStatus("");
    } catch { URL.revokeObjectURL(url); if (current === request.current) { setStatus(""); profileToast.error("This image could not be read. Choose a different image."); } }
  }
  async function apply() {
    if (!source || status || applying.current) return;
    applying.current = true;
    const current = ++request.current; setProgress(null);setStatus(`Preparing ${noun}…`);
    try {
      const image = new window.Image(); image.src = source; await image.decode();
      const crop = imageCrop(image.naturalWidth, image.naturalHeight, ratio, zoom, x, y);
      if (runtime && originalFile.current && !isCharacter) {
        const url = await runtime.upload(originalFile.current, "avatar", { left: Math.round(crop.x), top: Math.round(crop.y), width: Math.floor(crop.width), height: Math.floor(crop.width) }, uploadProgress);
        if (current === request.current) { onChange(url); close(); }
        return;
      }
      const canvas = document.createElement("canvas");
      const scale = isCharacter ? Math.min(1, 1600 / Math.max(crop.width, crop.height)) : 512 / crop.width;
      canvas.width = Math.max(1, Math.round(crop.width * scale)); canvas.height = Math.max(1, Math.round(crop.height * scale));
      const context = canvas.getContext("2d"); if (!context) throw new Error();
      context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error()), "image/webp", .9));
      if (current !== request.current) return;
      if (runtime) {
        const url = await runtime.upload(new File([blob], "character.webp", { type: "image/webp" }), "character", null, uploadProgress);
        if (current === request.current) { onChange(url); close(); }
        return;
      }
      const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(blob); });
      if (current === request.current) { onChange(data); close(); }
    } catch (error) { if (current === request.current) { setStatus(""); if (!(error instanceof ProfileClientError)) profileToast.error(error instanceof Error ? error.message : "Image processing failed. Please try again."); } } finally { applying.current = false; }
  }
  const ratio = !isCharacter ? 1 : ratioChoice === "Original" ? dimensions.width / dimensions.height : Number(ratioChoice.split(":")[0]) / Number(ratioChoice.split(":")[1]);
  const crop = imageCrop(dimensions.width, dimensions.height, ratio, zoom, x, y);
  return <Dialog.Root open={open} onOpenChange={value => { if (applying.current) return; if (value) {  setOpen(true); } else close(); }}><Dialog.Trigger asChild><ProfileActionButton variant={isCharacter ? "compact" : "default"} disabled={Boolean(runtime && !runtime.uploadsAvailable)} title={runtime && !runtime.uploadsAvailable ? "Image processing and moderation are not configured" : undefined} className={isCharacter ? undefined : styles.uploadTrigger}><UploadSimple size={15} aria-hidden="true" />{label ?? (isCharacter ? hasPhoto ? "Replace character" : "Add character" : hasPhoto ? "Upload new photo" : "Upload photo")}</ProfileActionButton></Dialog.Trigger><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.dialog} aria-busy={Boolean(status)}>
    <div className={styles.heading}><Dialog.Title>{isCharacter ? "Custom character" : "Profile photo"}</Dialog.Title><Dialog.Close disabled={Boolean(status)} aria-label={`Close ${noun} editor`}><X size={18} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>{isCharacter ? "Choose an image, select a crop ratio and adjust your character." : "Choose a photo and adjust the square crop."}</Dialog.Description>
    {isCharacter && <div className={styles.ratioOptions} role="group" aria-label="Character crop ratio">{["9:16", "2:3", "3:4", "4:5", "1:1", "Original"].map(value => <ProfileActionButton variant="compact" key={value} aria-pressed={ratioChoice === value} disabled={Boolean(status)} onClick={() => { setRatioChoice(value); setZoom(1); setX(.5); setY(.5); }}>{value}</ProfileActionButton>)}</div>}
    <input ref={fileInput} className={styles.srOnly} type="file" accept={isCharacter ? "image/png,image/webp" : "image/jpeg,image/png,image/webp"} aria-label={isCharacter ? "Choose character image" : "Choose profile photo"} onChange={read} />
    <div className={isCharacter ? styles.characterCropStage : undefined}>
    <div ref={cropRef} className={styles.crop} style={isCharacter ? { aspectRatio: ratio, width: Math.min(220, 300 * ratio) } : undefined} data-has-photo={Boolean(source)} role={source ? "group" : "button"} tabIndex={0} aria-label={source ? `${isCharacter ? ratioChoice : "Square"} ${noun} crop. Drag to move; scroll to zoom.` : `Upload ${noun} in crop area`} aria-describedby="photo-crop-help" onClick={() => { if (!source && !status) fileInput.current?.click(); }} onKeyDown={event => {
      if (!source) { if ((event.key === "Enter" || event.key === " ") && !status) { event.preventDefault(); fileInput.current?.click(); } return; }
      if (status) return;
      const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "=", "-"];
      if (!keys.includes(event.key)) return; event.preventDefault();
      if (event.key === "+" || event.key === "=") setZoom(value => Math.min(3, value + .1));
      else if (event.key === "-") setZoom(value => Math.max(1, value - .1));
      else if (event.key === "ArrowLeft") setX(value => Math.max(0, value - .03));
      else if (event.key === "ArrowRight") setX(value => Math.min(1, value + .03));
      else if (event.key === "ArrowUp") setY(value => Math.max(0, value - .03));
      else setY(value => Math.min(1, value + .03));
    }} onPointerDown={event => {
      if (!source || status || event.button !== 0 || (event.target instanceof Element && event.target.closest("button"))) return;
      event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x, y };
    }} onPointerMove={event => {
      const active = drag.current; if (!active || active.id !== event.pointerId || status) return;
      const scale = event.currentTarget.clientWidth / crop.width;
      const rangeX = (dimensions.width - crop.width) * scale;
      const rangeY = (dimensions.height - crop.height) * scale;
      if (rangeX > 0) setX(Math.min(1, Math.max(0, active.x - (event.clientX - active.startX) / rangeX)));
      if (rangeY > 0) setY(Math.min(1, Math.max(0, active.y - (event.clientY - active.startY) / rangeY)));
    }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
      {source ? <><Image src={source} alt={`${noun} crop`} draggable={false} unoptimized width={dimensions.width} height={dimensions.height} style={{ width: `${dimensions.width / crop.width * 100}%`, height: `${dimensions.height / crop.height * 100}%`, left: `${-crop.x / crop.width * 100}%`, top: `${-crop.y / crop.height * 100}%` }} /><span className={styles.cropGrid} aria-hidden="true" /><div className={styles.cropTools}><button aria-label={`Zoom out ${noun}`} disabled={Boolean(status) || zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - .15))}><Minus size={15} aria-hidden="true" /></button><output aria-label={`${noun} zoom`}>{Math.round(zoom * 100)}%</output><button aria-label={`Zoom in ${noun}`} disabled={Boolean(status) || zoom >= 3} onClick={() => setZoom(value => Math.min(3, value + .15))}><Plus size={15} aria-hidden="true" /></button><button aria-label={`Reset ${noun} crop`} disabled={Boolean(status)} onClick={() => { setZoom(1); setX(.5); setY(.5); }}><ArrowsClockwise size={15} aria-hidden="true" /></button></div></> : <UploadSimple size={32} aria-hidden="true" />}
    </div>
    </div>
    <p id="photo-crop-help" className={styles.cropHelp}>{source ? "Drag to reposition · Scroll to zoom" : `Click to choose a ${noun}`}</p>
    <p role="status" aria-live="polite">{status || (isCharacter ? `${ratioChoice} crop · PNG, WebP · Up to 15 MB` : "1:1 crop · JPG, PNG, WebP · Up to 10 MB")}</p>
    {status && <div className={styles.uploadProgress}><progress aria-label={status} max={100} value={progress ?? undefined}/><small>{progress === null ? "Please keep this window open." : `${progress}% uploaded`}</small></div>}
    <div className={styles.actions}><button disabled={Boolean(status)} onClick={() => fileInput.current?.click()}>{source ? "Choose another" : `Choose ${noun}`}</button><button className={styles.primary} disabled={!source || Boolean(status)} onClick={apply}>Use {noun}</button></div>
  </ProfileDialogContent></Dialog.Portal></Dialog.Root>;
}
