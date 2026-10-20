"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Check, MagnifyingGlass, MusicNotes, X } from "@phosphor-icons/react";
import type { JioSaavnResult } from "@/lib/member-profile/jiosaavn.mjs";
import { musicReference } from "@/lib/member-profile/music.mjs";
import { ProfileSongPreview } from "./profile-song-preview";
import styles from "./profile-music-editor.module.css";

export function ProfileJioSaavnSearch({ value, selectionPanel, busy, onChange, onSong }: { value:string; selectionPanel:ReactNode; busy:boolean; onChange:(value:string)=>void; onSong:(song:JioSaavnResult)=>void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<JioSaavnResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const controller = useRef<AbortController|null>(null);
  const retryAt = useRef(0);
  const selection = musicReference(value);
  const searching = query.trim().length > 0;
  function changeQuery(next:string) {
    controller.current?.abort();
    setQuery(next); setResults([]); setLoading(false); setMessage("");
  }
  useEffect(() => {
    if (query.trim().length < 2 || busy) return;
    const request = new AbortController();
    controller.current = request;
    const timer = window.setTimeout(async () => {
      if (retryAt.current > Date.now()) { setMessage("JioSaavn is temporarily unavailable. Please try again shortly."); return; }
      setLoading(true);
      try {
        const response = await fetch(`/api/profile-music/jiosaavn?q=${encodeURIComponent(query.trim())}&type=track`, { signal:request.signal });
        if (response.status === 429) {
          retryAt.current = Date.now() + Math.max(1, Number(response.headers.get("retry-after")) || 60) * 1000;
          throw new Error("JioSaavn is temporarily unavailable. Please try again shortly.");
        }
        if (!response.ok) throw new Error("Search is unavailable. Try again.");
        const result = await response.json();
        if (!request.signal.aborted) { setResults(result.data); setMessage(result.data.length ? "" : "No playable songs found."); }
      } catch (error) { if (!request.signal.aborted) setMessage(error instanceof Error ? error.message : "Search is unavailable."); }
      finally { if (!request.signal.aborted) setLoading(false); }
    }, 700);
    return () => { window.clearTimeout(timer); request.abort(); };
  }, [query, busy]);
  return <div className={styles.jiosaavnSearch}>
    <form onSubmit={event => event.preventDefault()} role="search">
      <label className={styles.srOnly} htmlFor="profile-jiosaavn-query">Search songs or artists</label>
      <div className={styles.searchBar}><MagnifyingGlass size={17} aria-hidden="true" /><input id="profile-jiosaavn-query" type="search" placeholder="Search songs or artists" maxLength={100} value={query} disabled={busy} onChange={event => changeQuery(event.target.value)} />{query && <button className={styles.clearSearch} type="button" aria-label="Clear music search" onClick={() => changeQuery("")}><X size={16} aria-hidden="true" /></button>}</div>
    </form>
    {loading && <p role="status">Searching…</p>}
    {message && <p role="status">{message}</p>}
    {searching && results.length > 0 && <div className={styles.searchResults} aria-label="Song search results">{results.map(item => {
      const selected = selection?.kind === item.kind && selection.id === item.id;
      return <div className={styles.resultRow} key={item.id} data-selected={selected}>
        <div className={styles.songDetails}>{item.artwork ? <Image src={item.artwork} width={42} height={42} alt="" unoptimized /> : <MusicNotes size={30} aria-hidden="true" />}<span><strong>{item.title}</strong><small>{item.artist}</small></span></div>
        <div className={styles.resultActions}>{item.src && <ProfileSongPreview src={item.src} title={item.title} disabled={busy} />}<button className={styles.selectSong} type="button" disabled={busy} aria-label={`Select ${item.title} by ${item.artist}`} aria-pressed={selected} onClick={() => { onSong(item); onChange(`jiosaavn:track:${item.id}`); }}>{selected ? <><Check size={14} aria-hidden="true" />Selected</> : "Select"}</button></div>
      </div>;
    })}</div>}
    {!searching && selectionPanel}
  </div>;
}
