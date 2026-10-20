"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";
import styles from "./profile-music-editor.module.css";

export function ProfileSongPreview({ src, title, disabled }: { src: string; title: string; disabled: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef(0);
  useEffect(() => {
    const element = audio.current;
    const stop = () => { if (document.hidden) { attempt.current++; element?.pause(); } };
    document.addEventListener("visibilitychange", stop);
    return () => { element?.pause(); document.removeEventListener("visibilitychange", stop); };
  }, []);
  useEffect(() => { if (disabled) { attempt.current++; audio.current?.pause(); } }, [disabled]);
  async function toggle() {
    const element = audio.current;
    if (!element) return;
    const current = ++attempt.current;
    if (!element.paused) { element.pause(); return; }
    setError("");
    try {
      document.querySelectorAll<HTMLAudioElement>("audio[data-profile-song-preview]").forEach(other => { if (other !== element) other.pause(); });
      await element.play();
      if (current !== attempt.current) element.pause();
    } catch { if (current === attempt.current) setError("Unable to play this song. Try again."); }
  }
  return <div className={styles.inlinePreview}>
    <audio ref={audio} src={src} preload="none" data-profile-song-preview onPlay={event => { document.querySelectorAll<HTMLAudioElement>("audio[data-profile-song-preview]").forEach(other => { if (other !== event.currentTarget) other.pause(); }); setPlaying(true); }} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => { setPlaying(false); setError("This song is unavailable."); }} />
    <button className={styles.previewPlay} type="button" disabled={disabled} aria-label={`${playing ? "Pause" : "Preview"} ${title}`} aria-pressed={playing} onClick={() => void toggle()}>{playing ? <Pause size={17} weight="fill" aria-hidden="true" /> : <Play size={17} weight="fill" aria-hidden="true" />}</button>
    {error && <span className={styles.previewError} role="alert">{error}</span>}
  </div>;
}
