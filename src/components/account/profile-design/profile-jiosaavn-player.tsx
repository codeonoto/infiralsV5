"use client";

import { useEffect, useState } from "react";
import { MusicPlayer } from "@/components/ui/music-player";
import type { JioSaavnSelection } from "@/lib/member-profile/jiosaavn.mjs";
import styles from "./profile-music-activity.module.css";

export function ProfileJioSaavnPlayer({ kind, id, active = true, autoPlay = true, onChangeMusic }: { kind:string; id:string; active?:boolean; autoPlay?:boolean; onChangeMusic?:()=>void }) {
  const [data,setData] = useState<JioSaavnSelection | null>(null);
  const [error,setError] = useState("");
  const [attempt,setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/profile-music/jiosaavn?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`, {signal:AbortSignal.any([controller.signal, AbortSignal.timeout(20000)])})
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error === "PLAYLIST_TOO_LARGE" ? "Choose a playlist with 100 tracks or fewer." : "JioSaavn could not load this music. Retry in a moment.");
        return result;
      })
      .then(result => { if (!controller.signal.aborted) setData(result.data); })
      .catch(error => { if (!controller.signal.aborted) setError(error instanceof Error && error.name === "TimeoutError" ? "JioSaavn is taking too long. Please retry." : error instanceof Error ? error.message : "JioSaavn could not load. Please retry."); });
    return () => controller.abort();
  },[kind,id,attempt]);
  if (error) return <div className={styles.musicRecovery}><p className={styles.musicHint} role="alert">{error}</p><button type="button" onClick={() => { setError(""); setData(null); setAttempt(value => value + 1); }}>Retry music</button>{onChangeMusic && <button type="button" onClick={onChangeMusic}>Change music</button>}</div>;
  if (!data) return <p className={styles.musicHint} role="status">Loading music…</p>;
  return <div className={styles.jiosaavnBody} data-profile-music-source={`jiosaavn:${kind.slice(9)}:${id}`} data-profile-music-title={data.tracks[0]?.title} data-profile-music-artist={data.tracks[0]?.artist} data-profile-music-artwork={data.tracks[0]?.artwork??undefined} data-profile-music-provider="JioSaavn"><MusicPlayer key={`${kind}:${id}`} tracks={data.tracks} active={active} autoPlay={autoPlay} allowUploads={false} compact onChangeMusic={onChangeMusic} sourceURL={data.url || "https://www.jiosaavn.com"} /></div>;
}

