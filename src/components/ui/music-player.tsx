"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Plus, SpeakerHigh, SpeakerSlash, MusicNotes } from "@phosphor-icons/react";
import { Popover } from "radix-ui";
import { JioSaavnLogoIcon } from "@/components/brand-icons";
import styles from "./music-player.module.css";

const sample = {
  title: "Sunshine Mix", artist: "Lookee Stefane · Sample audio",
  src: "https://cdn.21st.dev/assets/mirror/ca/cadd2666c5571e12fafdb21697b26aef6f196a5a9c28e708129870167679991d.mp3",
};
const formatTime = (time: number) => `${Math.floor(time / 60).toString().padStart(2, "0")}:${Math.floor(time % 60).toString().padStart(2, "0")}`;
export type MusicTrack = {title:string;artist:string;src:string;artwork?:string|null;url?:string|null};

export function MusicPlayer({ active = true, tracks: initialTracks, autoPlay = false, allowUploads = true, compact = false, onChangeMusic, sourceURL }: { active?: boolean; tracks?: MusicTrack[]; autoPlay?: boolean; allowUploads?: boolean; compact?: boolean; onChangeMusic?: () => void; sourceURL?: string }) {
  const playerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const coverSpin = useRef<Animation | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  const shouldPlay = useRef(false);
  const userPaused = useRef(false);
  const [tracks, setTracks] = useState<MusicTrack[]>(initialTracks?.length ? initialTracks : [sample]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [repeat, setRepeat] = useState(Boolean(initialTracks));
  const [error, setError] = useState("");
  const [volume, setVolume] = useState(0.5);
  const track = tracks[index];

  useEffect(() => { if (audioRef.current) audioRef.current.volume = 0.5; }, []);
  useEffect(() => {
    const cover = coverRef.current;
    if (!cover) return;
    // Keep playback motion independent of the page's decorative CSS animations.
    const spin = cover.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 24000, iterations: Infinity });
    spin.pause();
    coverSpin.current = spin;
    return () => { spin.cancel(); coverSpin.current = null; };
  }, []);
  useEffect(() => {
    if (playing && active) coverSpin.current?.play();
    else coverSpin.current?.pause();
  }, [playing, active]);
  useEffect(() => () => { urls.current.forEach(url => URL.revokeObjectURL(url)); }, []);
  useEffect(() => { if (!active) { shouldPlay.current = false; audioRef.current?.pause(); } }, [active]);
  useEffect(() => {
    const element = playerRef.current;
    const audio = audioRef.current;
    if (!element || !audio) return;
    let attempted = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!element.getClientRects().length) { shouldPlay.current = false; audio.pause(); }
      if (active && autoPlay && !attempted && !userPaused.current && entry.intersectionRatio > .5 && document.visibilityState === "visible") {
        attempted = true;
        void audio.play().then(() => { if (userPaused.current) audio.pause(); }).catch(() => {});
      }
    }, {threshold:[0,.51,1]});
    observer.observe(element);
    // Backgrounding the browser must not interrupt audio playback.
    // Inactive profiles and unmounting still pause through their lifecycle cleanup.
    return () => { observer.disconnect(); audio.pause(); };
  }, [active,autoPlay]);

  async function play() {
    const audio = audioRef.current;
    if (!audio || !active) return;
    setError("");
    userPaused.current = false;
    try { await audio.play(); if (userPaused.current) audio.pause(); setDuration(Number.isFinite(audio.duration) ? audio.duration : 0); } catch (error) { if (!(error instanceof DOMException && ["NotAllowedError", "AbortError"].includes(error.name))) setError("This track is unavailable. Choose another song."); }
  }
  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio || !active) return;
    if (!audio.paused) { userPaused.current = true; shouldPlay.current = false; audio.pause(); }
    else void play();
  }
  function changeTrack(next: number) {
    shouldPlay.current = playing;
    audioRef.current?.pause();
    setTime(0); setDuration(0); setError(""); setIndex(next);
  }
  function nextTrack() {
    if (tracks.length < 2) return;
    const next = (index + 1) % tracks.length;
    changeTrack(next);
  }

  const volumeControl = <Popover.Root><Popover.Trigger className={styles.volumeButton} aria-label="Adjust volume" title="Volume">{volume === 0 ? <SpeakerSlash size={14} aria-hidden="true" /> : <SpeakerHigh size={14} aria-hidden="true" />}</Popover.Trigger><Popover.Portal><Popover.Content className={styles.volumePanel} side="right" align="start" sideOffset={8} collisionPadding={12} aria-label="Music volume"><div><span>Volume</span><output>{Math.round(volume * 100)}%</output></div><input aria-label="Music volume" aria-orientation="vertical" type="range" min={0} max={100} step={1} value={Math.round(volume * 100)} onChange={event => { const value = Number(event.target.value) / 100; setVolume(value); if (audioRef.current) audioRef.current.volume = value; }} /><Popover.Arrow className={styles.volumeArrow} /></Popover.Content></Popover.Portal></Popover.Root>;

  return <div ref={playerRef} className={styles.player} data-layout={compact ? "compact" : "standard"}>
    {sourceURL && <header className={styles.playerHeader}><h2><JioSaavnLogoIcon size={18} />Music</h2><a href={sourceURL} target="_blank" rel="noopener noreferrer">Music on JioSaavn</a>{volumeControl}</header>}
    <audio ref={audioRef} src={track.src} preload="metadata" loop={repeat && tracks.length === 1}
      onLoadedMetadata={event => {
        setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0);
        if (shouldPlay.current) { shouldPlay.current = false; void play(); }
      }}
      onDurationChange={event => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
      onCanPlay={event => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
      onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => { setPlaying(false); if (tracks.length === 1 && audioRef.current?.loop && !userPaused.current) { audioRef.current.currentTime = 0; void play(); } else if (tracks.length > 1 && (repeat || index < tracks.length - 1)) { shouldPlay.current = true; setTime(0); setDuration(0); setIndex((index + 1) % tracks.length); } }}
      onError={() => { shouldPlay.current = false; setPlaying(false); setError("This track is unavailable. Choose another song."); }} />
    <div className={styles.song}>
      <div ref={coverRef} className={styles.record} data-playing={playing} aria-hidden="true">{track.artwork || !initialTracks ? <Image src={track.artwork || "/assets/profile-design/after-hours-cover.svg"} alt="" width={60} height={60} unoptimized /> : <span className={styles.coverPlaceholder}><Play size={22} aria-hidden="true" /></span>}</div>
      <div className={styles.details}><h3>{track.url ? <a href={track.url} target="_blank" rel="noopener noreferrer">{track.title}</a> : track.title}</h3><p>{track.artist}</p></div>
      {allowUploads && <button className={styles.add} aria-label="Add audio files" title="Add audio files" onClick={() => fileRef.current?.click()}><Plus size={14} aria-hidden="true" /></button>}
      {!sourceURL && volumeControl}
    </div>
    {allowUploads && <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={event => {
      const files = Array.from(event.target.files ?? []).filter(file => file.type.startsWith("audio/"));
      if (!files.length) return;
      const added = files.map(file => { const src = URL.createObjectURL(file); urls.current.push(src); return { title: file.name.replace(/\.[^.]+$/, ""), artist: "Local audio", src }; });
      shouldPlay.current = false; audioRef.current?.pause(); setTracks(added); setIndex(0); setTime(0); setDuration(0); setError(""); event.target.value = "";
    }} />}
    <div className={styles.progress}><span>{formatTime(time)}</span><input aria-label="Seek through song" aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`} type="range" min={0} max={duration || 1} step={0.1} value={Math.min(time, duration)} disabled={!duration} style={{ "--progress": `${duration ? time / duration * 100 : 0}%` } as CSSProperties} onChange={event => { if (audioRef.current) { audioRef.current.currentTime = Number(event.target.value); setTime(Number(event.target.value)); } }} /><span>{formatTime(duration)}</span></div>
    <div className={styles.controls}>
      {onChangeMusic ? <button type="button" className={styles.changeMusic} aria-label="Change music" title="Change music" onClick={onChangeMusic}><MusicNotes size={18} aria-hidden="true" /></button> : <button type="button" aria-label="Shuffle" disabled><Shuffle size={18} aria-hidden="true" /></button>}
      <button aria-label="Previous song or restart" onClick={() => { if (audioRef.current && (time > 3 || tracks.length === 1)) { audioRef.current.currentTime = 0; setTime(0); } else changeTrack((index - 1 + tracks.length) % tracks.length); }}><SkipBack size={19} weight="fill" aria-hidden="true" /></button>
      <button type="button" className={styles.play} aria-label={playing ? "Pause song" : "Play song"} disabled={!active} onClick={togglePlayback}>{playing ? <Pause size={21} weight="fill" aria-hidden="true" /> : <Play size={21} weight="fill" aria-hidden="true" />}</button>
      <button aria-label="Next song" disabled={tracks.length < 2} onClick={nextTrack}><SkipForward size={19} weight="fill" aria-hidden="true" /></button>
      <button type="button" aria-label={tracks.length > 1 ? "Repeat playlist" : "Repeat song"} title={repeat ? "Turn loop off" : "Turn loop on"} aria-pressed={repeat} onClick={() => {
        const next = !repeat;
        setRepeat(next);
        const audio = audioRef.current;
        if (audio) { audio.loop = next && tracks.length === 1; if (next && audio.ended) { audio.currentTime = 0; void play(); } }
      }}><Repeat size={18} aria-hidden="true" /></button>
    </div>
    {error && <p className={styles.error} role="alert">{error}</p>}
  </div>;
}


