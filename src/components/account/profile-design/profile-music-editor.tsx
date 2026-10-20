"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { MusicNotes } from "@phosphor-icons/react";
import { JioSaavnLogoIcon, SoundcloudLogoIcon } from "@/components/brand-icons";
import type { JioSaavnResult } from "@/lib/member-profile/jiosaavn.mjs";
import { musicReference } from "@/lib/member-profile/music.mjs";
import styles from "./profile-music-editor.module.css";
import { ProfileActionButton } from "./profile-action-button";
import { ProfileJioSaavnSearch } from "./profile-jiosaavn-search";
import { ProfileSongPreview } from "./profile-song-preview";

export function ProfileMusicEditor({ value, savedValue, busy = false, onChange, onSave, onCancel, onRemove, sourceHelp }: { sourceHelp?: ReactNode; value: string; savedValue: string; busy?: boolean; onChange: (value: string) => void; onSave: () => void; onCancel: () => void; onRemove: () => void }) {
  const dirty = value !== savedValue;
  const categoryId = useId();
  const selection = musicReference(value);
  const [provider, setProvider] = useState<"jiosaavn" | "soundcloud">(selection?.kind.startsWith("soundcloud_") ? "soundcloud" : "jiosaavn");
  const drafts = useRef({ jiosaavn: selection?.kind.startsWith("jiosaavn_") ? value : "", soundcloud: selection?.kind.startsWith("soundcloud_") ? value : "" });
  const validSelection = provider === "soundcloud" ? selection?.kind === "soundcloud_track" : selection?.kind === "jiosaavn_track";
  const [songs, setSongs] = useState<Record<string, JioSaavnResult>>({});
  const [failedValue, setFailedValue] = useState("");
  const saved = musicReference(savedValue);
  const savedSong = saved?.kind === "jiosaavn_track" ? songs[saved.id] ?? null : null;
  const savedSoundCloud = saved?.kind.startsWith("soundcloud_");
  const savedTitle = savedSoundCloud ? saved?.id.split("/").at(-1)?.replaceAll("-", " ") : savedSong?.title;
  function switchProvider(next: "jiosaavn" | "soundcloud") {
    if (next === provider || busy) return;
    drafts.current[provider] = value;
    setProvider(next);
    onChange(drafts.current[next]);
  }
  function cancel() {
    drafts.current = { jiosaavn: saved?.kind.startsWith("jiosaavn_") ? savedValue : "", soundcloud: savedSoundCloud ? savedValue : "" };
    setProvider(savedSoundCloud ? "soundcloud" : "jiosaavn");
    onCancel();
  }
  useEffect(() => {
    const reference = musicReference(savedValue);
    if (!reference || reference.kind !== "jiosaavn_track") return;
    const request = new AbortController();
    fetch(`/api/profile-music/jiosaavn?kind=${reference.kind}&id=${encodeURIComponent(reference.id)}`, { signal:request.signal })
      .then(async response => { if (!response.ok) throw new Error("Unavailable"); return response.json(); })
      .then(result => { if (!request.signal.aborted) setSongs(current => ({ ...current, [reference.id]: { ...result.data, ...result.data.tracks[0] } })); })
      .catch(() => { if (!request.signal.aborted) setFailedValue(savedValue); });
    return () => request.abort();
  }, [savedValue]);
  const songPanel = <div className={styles.songShowcase} aria-label="Current profile song"><div className={styles.showcaseDetails}>{savedSoundCloud ? <SoundcloudLogoIcon size={32} /> : savedSong?.artwork ? <Image src={savedSong.artwork} width={44} height={44} alt="" unoptimized /> : <MusicNotes size={32} aria-hidden="true" />}<span><strong>{savedValue ? savedTitle ?? (failedValue === savedValue ? "Song unavailable" : "Loading song…") : "No song"}</strong>{(savedSong?.artist || savedSoundCloud) && <small>{savedSong?.artist || saved?.id.split("/")[0]}</small>}</span></div>{savedSong?.src && <ProfileSongPreview key={savedValue} src={savedSong.src} title={savedSong.title} disabled={busy} />}</div>;
  return <div className={styles.editor}>
    {/* YouTube remains paused; its editor is retained in profile-music-providers.disabled.txt. */}
    <div className={styles.providerRow}><div className={styles.providerTabs} role="tablist" aria-label="Music source">{(["jiosaavn", "soundcloud"] as const).map((name, index) => <button type="button" role="tab" id={`${categoryId}-${name}`} aria-controls={`${categoryId}-panel`} aria-selected={provider === name} tabIndex={provider === name ? 0 : -1} disabled={busy} key={name} onClick={() => switchProvider(name)} onKeyDown={event => { if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return; event.preventDefault(); const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index; switchProvider(nextIndex === 0 ? "jiosaavn" : "soundcloud"); event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus(); }}>{name === "jiosaavn" ? <JioSaavnLogoIcon size={16} /> : <SoundcloudLogoIcon size={19} />}{name === "jiosaavn" ? "JioSaavn" : "SoundCloud"}</button>)}</div>{sourceHelp}</div>
    <div className={styles.searchContent} id={`${categoryId}-panel`} role="tabpanel" aria-labelledby={`${categoryId}-${provider}`}>
      {provider === "jiosaavn" ? <ProfileJioSaavnSearch value={value} selectionPanel={songPanel} busy={busy} onChange={onChange} onSong={song => setSongs(current => ({ ...current, [song.id]:song }))} /> : <div className={styles.soundcloudEditor}>
        <label className={styles.srOnly} htmlFor={`${categoryId}-link`}>SoundCloud song link</label>
        <div className={styles.searchBar}><SoundcloudLogoIcon size={19} /><input id={`${categoryId}-link`} type="url" placeholder="Paste a song link from SoundCloud" value={value} maxLength={2048} disabled={busy} onChange={event => onChange(event.target.value)} aria-describedby={value && !validSelection ? `${categoryId}-link-error` : undefined} aria-invalid={Boolean(value && !validSelection)} /></div>
        {value && !validSelection && <p id={`${categoryId}-link-error`} role="status">Enter a SoundCloud song link.</p>}
        {songPanel}
      </div>}
    </div>
    <div className={styles.footer}>
      <div className={styles.savedSong} aria-label="Saved profile song">{savedSoundCloud ? <SoundcloudLogoIcon size={24} /> : savedSong?.artwork ? <Image src={savedSong.artwork} width={30} height={30} alt="" unoptimized /> : <MusicNotes size={22} aria-hidden="true" />}<span title={savedTitle}>{savedValue ? savedTitle ?? (failedValue === savedValue ? "Song unavailable" : "Loading song…") : "No song"}</span></div>
      <div className={styles.footerActions}>
        <ProfileActionButton variant="compact" disabled={!dirty || !validSelection || busy} onClick={onSave}>Save changes</ProfileActionButton>
        <ProfileActionButton variant="compact" disabled={!dirty || busy} onClick={cancel}>Cancel</ProfileActionButton>
        <ProfileActionButton variant="compact" disabled={(!value && !savedValue) || busy} onClick={onRemove}>Remove song</ProfileActionButton>
      </div>
    </div>
  </div>;
}
