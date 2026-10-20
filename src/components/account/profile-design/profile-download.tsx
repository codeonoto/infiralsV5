"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { Dialog } from "radix-ui";
import { DownloadSimple, X } from "@phosphor-icons/react";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import { profileCharacters } from "./profile-editor-model";
import type { ProfilePreview } from "./profile-safe-preview";
import { profilePosterSnapshot, type PosterMusicMetadata } from "./profile-poster";
import { musicURL } from "@/lib/member-profile/music.mjs";
import { profileFetch } from "@/lib/member-profile/client";
import styles from "./profile-download.module.css";
const ProfilePosterScene = dynamic(() => import("./profile-poster-scene"), { ssr: false });
export function ProfileDownload({ value, characterURL }: {
  value: ProfilePreview;
  characterURL?: string;
}) {
  const [open, setOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{
    url: string;
    username: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(true);
  const [snapshot, setSnapshot] = useState<{
    value: ProfilePreview;
    characterURL?: string;
    font: string;
    music: PosterMusicMetadata | null;
  }>({ value, characterURL, font: "", music: null });
  const button = useRef<HTMLButtonElement>(null);
  const objectURL = useRef("");
  const onReady = useCallback((blob: Blob) => { if (objectURL.current)
    URL.revokeObjectURL(objectURL.current); objectURL.current = URL.createObjectURL(blob); setResult({ url: objectURL.current, username: snapshot.value.username }); }, [snapshot]);
  const onError = useCallback((message: string) => setError(message), []);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void profileFetch<ProfilePreview>(`/public/${encodeURIComponent(value.username)}`, "GET", undefined, undefined, controller.signal).then(next => {
      if (controller.signal.aborted) return;
      setSnapshot(previous => ({ ...previous, value: next, music: musicURL(previous.value.spotify) === musicURL(next.spotify) ? previous.music : null }));
      setPreparing(false);
    }).catch(() => { if (!controller.signal.aborted) setError("Your profile could not be loaded. Try again."); });
    return () => controller.abort();
  }, [open, retry, value.username]);
  useEffect(() => {
    return () => { if (objectURL.current) {
      URL.revokeObjectURL(objectURL.current);
      objectURL.current = "";
    } };
  }, [open]);
  const poster = useMemo(() => profilePosterSnapshot(snapshot.value, snapshot.characterURL ?? snapshot.value.characterURL ?? profileCharacters.find(item => item.id === snapshot.value.character?.galleryId)?.src ?? undefined), [snapshot]);
  const appearance = open ? snapshot.value.appearance : value.appearance;
  const theme = { "--profile-theme-start": appearance.start, "--profile-theme-end": appearance.end, "--font-profile-card": snapshot.font || "Arial, Helvetica, sans-serif", "--profile-muted": appearance.mode === "dark" ? "#c2c9b8" : "#737864", "--profile-control-bg": appearance.mode === "dark" ? "#ffffff0b" : "#ffffff80", "--profile-control-border": appearance.mode === "dark" ? "#ffffff25" : "#a6a88b50" } as CSSProperties;
  return <Dialog.Root open={open} onOpenChange={next => {
      setOpen(next);
      setResult(null);
      setError("");
      if (next) {
        setPreparing(true);
        const selection = musicURL(value.spotify);
        const player = Array.from(button.current?.closest("[data-product-visitor]")?.querySelectorAll<HTMLElement>("[data-profile-music-source]") ?? []).find(node => node.dataset.profileMusicSource === selection);
        const music = player?.dataset.profileMusicTitle ? { title: player.dataset.profileMusicTitle, artist: player.dataset.profileMusicArtist ?? "", artwork: player.dataset.profileMusicArtwork, provider: player.dataset.profileMusicProvider ?? "" } : null;
        setSnapshot({ value, characterURL, music, font: button.current ? getComputedStyle(button.current).getPropertyValue("--font-profile-card").trim() : "" });
      }
    }}>
  <Dialog.Trigger asChild><button ref={button} type="button"><DownloadSimple size={16} aria-hidden="true"/>Download</button></Dialog.Trigger>
  <Dialog.Portal><ProfileDialogOverlay /><ProfileDialogContent className={styles.dialog} data-profile-theme={appearance.mode} style={theme}>
   <div className={styles.heading}><Dialog.Title>Download profile</Dialog.Title><Dialog.Close aria-label="Close download"><X size={18} aria-hidden="true"/></Dialog.Close></div>
   <Dialog.Description>A poster of your profile.</Dialog.Description>
   {open && !preparing && !error && <ProfilePosterScene key={`${retry}:${snapshot.value.username}`} value={poster} font={snapshot.font} currentMusic={snapshot.music} onReady={onReady} onError={onError}/>}
   <div className={styles.preview} aria-busy={!result && !error}>
    {/* The blob is the export itself; Next image optimization cannot serve it. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {result ? <img src={result.url} width={2700} height={3600} alt={`Profile poster for ${snapshot.value.displayName}`}/> : <p role="status">{error || "Creating your profile image…"}</p>}
   </div>
   <div className={styles.footer}><span>PNG · 2700 × 3600</span>{error ? <button type="button" onClick={() => { setError(""); setResult(null); setPreparing(true); setRetry(n => n + 1); }}>Try again</button> : result ? <a href={result.url} download={`infirals-${result.username}-profile.png`}><DownloadSimple size={17} aria-hidden="true"/>Download PNG</a> : <button type="button" disabled>Creating image…</button>}</div>
  </ProfileDialogContent></Dialog.Portal>
 </Dialog.Root>;
}
