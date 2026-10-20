"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Popover } from "radix-ui";
import { MusicNotes, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { SoundcloudLogoIcon } from "@/components/brand-icons";
import playerStyles from "@/components/ui/music-player.module.css";
import styles from "./profile-music-activity.module.css";
import { disposeSoundCloudWidget } from "./soundcloud-widget-lifecycle.mjs";

type Sound = { title?: string; artwork_url?: string; duration?: number; user?: { username?: string; permalink_url?: string } };
type WidgetEvent = { currentPosition?: number };
type Widget = {
  bind: (event: string, callback: (event?: WidgetEvent) => void) => void;
  unbind: (event: string) => void;
  play: () => void; pause: () => void; seekTo: (time: number) => void;
  setVolume: (volume: number) => void;
  getCurrentSound: (callback: (sound: Sound) => void) => void;
  getDuration: (callback: (duration: number) => void) => void;
};
type SoundCloudAPI = { Widget: ((iframe: HTMLIFrameElement) => Widget) & { Events: Record<string, string> } };
let apiPromise: Promise<SoundCloudAPI> | undefined;
function soundcloudAPI() {
  const target = window as Window & { SC?: SoundCloudAPI };
  if (target.SC?.Widget) return Promise.resolve(target.SC);
  if (!apiPromise) apiPromise = new Promise<SoundCloudAPI>((resolve, reject) => {
    const script = document.createElement("script");
    const failed = () => { apiPromise = undefined; script.remove(); reject(new Error("Player unavailable")); };
    const timeout = window.setTimeout(failed, 15000);
    script.src = "https://w.soundcloud.com/player/api.js";
    script.onload = () => { window.clearTimeout(timeout); if (target.SC?.Widget) resolve(target.SC); else failed(); };
    script.onerror = () => { window.clearTimeout(timeout); failed(); };
    document.head.appendChild(script);
  });
  return apiPromise;
}
function safeLink(value: string | undefined, domain: string) {
  try { const url = new URL(value ?? ""); return url.protocol === "https:" && !url.username && !url.password && !url.port && (url.hostname === domain || url.hostname.endsWith(`.${domain}`)) ? url.href : undefined; } catch { return undefined; }
}
const formatTime = (milliseconds: number) => `${Math.floor(milliseconds / 60000).toString().padStart(2, "0")}:${Math.floor(milliseconds / 1000 % 60).toString().padStart(2, "0")}`;

export function ProfileSoundCloudPlayer({ url, autoPlay = false, onChangeMusic }: { url: string; autoPlay?: boolean; onChangeMusic?: () => void }) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const spin = useRef<Animation | null>(null);
  const widget = useRef<Widget | null>(null);
  const repeatEnabled = useRef(true);
  const [sound, setSound] = useState<Sound | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [repeat, setRepeat] = useState(true);
  const [volume, setVolume] = useState(50);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [nativeControls, setNativeControls] = useState(false);

  useEffect(() => {
    const animation = cover.current?.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 24000, iterations: Infinity });
    animation?.pause(); spin.current = animation ?? null;
    return () => { animation?.cancel(); spin.current = null; };
  }, []);
  useEffect(() => { if (playing) spin.current?.play(); else spin.current?.pause(); }, [playing]);
  useEffect(() => {
    const element = iframe.current;
    const container = root.current;
    if (!element || !container) return;
    let disposed = false, loaded = false, visible = false, attempted = false;
    let engine: Widget | undefined;
    let events: Record<string, string> | undefined;
    const readyTimeout = window.setTimeout(() => {
      if (!disposed && !loaded) setMessage("SoundCloud is taking too long. Use Music on SoundCloud above to open the song.");
    }, 20000);
    const autoplay = () => {
      if (autoPlay && !window.matchMedia("(pointer:coarse)").matches && !disposed && loaded && visible && !attempted && document.visibilityState === "visible") { attempted = true; engine?.play(); }
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.intersectionRatio > .5; autoplay(); }, { threshold: [0, .51, 1] });
    observer.observe(container);
    // Only retry initial autoplay on return; backgrounding must not pause music.
    const visibility = () => { if (!document.hidden) autoplay(); };
    document.addEventListener("visibilitychange", visibility);
    soundcloudAPI().then(api => {
      if (disposed) return;
      engine = api.Widget(element); widget.current = engine; events = api.Widget.Events;
      const metadata = () => {
        engine?.getCurrentSound(value => { if (!disposed) setSound(value); });
        engine?.getDuration(value => { if (!disposed) setDuration(Number.isFinite(value) ? value : 0); });
      };
      engine.bind(events.READY, () => { if (disposed) return; window.clearTimeout(readyTimeout); setMessage(""); engine?.setVolume(50); metadata(); loaded = true; setReady(true); autoplay(); });
      engine.bind(events.PLAY, () => { if (disposed) return; attempted = true; setPlaying(true); setMessage(""); metadata(); });
      engine.bind(events.PAUSE, () => { if (!disposed) { setPlaying(false); } });
      engine.bind(events.PLAY_PROGRESS, event => { if (!disposed && Number.isFinite(event?.currentPosition)) setPosition(event!.currentPosition!); });
      engine.bind(events.ERROR, () => { if (!disposed) { window.clearTimeout(readyTimeout); setPlaying(false); setMessage("SoundCloud could not play this song here. Retry or open it on SoundCloud."); } });
      engine.bind(events.FINISH, () => { if (disposed) return; if (repeatEnabled.current) { engine?.seekTo(0); engine?.play(); } else { setPlaying(false); } });
    }).catch(() => { window.clearTimeout(readyTimeout); if (!disposed) setMessage("SoundCloud could not load. Try again or use Music on SoundCloud above."); });
    return () => {
      disposed = true; window.clearTimeout(readyTimeout); observer.disconnect(); document.removeEventListener("visibilitychange", visibility);
      disposeSoundCloudWidget(engine, events, element);
      widget.current = null;
    };
  }, [url, autoPlay, attempt]);

  const artwork = safeLink(sound?.artwork_url, "sndcdn.com");
  const artistURL = safeLink(sound?.user?.permalink_url, "soundcloud.com");
  const source = `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23869956&auto_play=false&show_artwork=true&show_comments=false&show_user=true&show_playcount=false&buying=false&sharing=false&download=false&single_active=true&visual=false`;
  return <div ref={root} className={`${playerStyles.player} ${styles.soundcloudCustom}`} data-layout="compact" data-native={nativeControls} data-profile-music-source={url} data-profile-music-title={sound?.title} data-profile-music-artist={sound?.user?.username} data-profile-music-artwork={sound?.artwork_url??undefined} data-profile-music-provider="SoundCloud">
    <div className={styles.soundcloudEngine} aria-hidden={!nativeControls}><iframe key={attempt} ref={iframe} src={source} title="SoundCloud playback engine" width="300" height="166" allow="autoplay" tabIndex={nativeControls ? 0 : -1} referrerPolicy="strict-origin-when-cross-origin" /></div>
    <header className={playerStyles.playerHeader}><h2><SoundcloudLogoIcon size={18} />Music</h2><a href={url} target="_blank" rel="noopener noreferrer">Music on SoundCloud</a><Popover.Root><Popover.Trigger className={playerStyles.volumeButton} aria-label="Adjust volume" title="Volume" disabled={!ready}>{volume === 0 ? <SpeakerSlash size={14} aria-hidden="true" /> : <SpeakerHigh size={14} aria-hidden="true" />}</Popover.Trigger><Popover.Portal><Popover.Content className={playerStyles.volumePanel} side="right" align="start" sideOffset={8} collisionPadding={12}><div><span>Volume</span><output>{volume}%</output></div><input type="range" aria-label="Music volume" aria-orientation="vertical" min={0} max={100} value={volume} onChange={event => { const value = Number(event.target.value); setVolume(value); widget.current?.setVolume(value); }} /><Popover.Arrow className={playerStyles.volumeArrow} /></Popover.Content></Popover.Portal></Popover.Root></header>
    <div className={playerStyles.song}><div ref={cover} className={playerStyles.record} aria-hidden="true">{artwork ? <Image src={artwork} width={110} height={110} alt="" unoptimized /> : <span className={playerStyles.coverPlaceholder}><SoundcloudLogoIcon size={30} /></span>}</div><div className={playerStyles.details}><h3><a href={url} target="_blank" rel="noopener noreferrer">{sound?.title || (message ? "SoundCloud music" : "Loading music…")}</a></h3><p>{artistURL ? <a href={artistURL} target="_blank" rel="noopener noreferrer">{sound?.user?.username}</a> : sound?.user?.username}</p></div></div>
    <div className={playerStyles.progress}><span>{formatTime(position)}</span><input type="range" min={0} max={duration || 1} step={100} value={Math.min(position, duration || 1)} disabled={!ready || !duration} aria-label="Seek through song" aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`} style={{ "--progress": `${duration ? position / duration * 100 : 0}%` } as CSSProperties} onChange={event => { const value = Number(event.target.value); setPosition(value); widget.current?.seekTo(value); }} /><span>{formatTime(duration)}</span></div>
    <div className={playerStyles.controls}>{onChangeMusic ? <button type="button" className={playerStyles.changeMusic} aria-label="Change music" title="Change music" onClick={onChangeMusic}><MusicNotes size={18} aria-hidden="true" /></button> : <button type="button" aria-label="Shuffle" disabled><Shuffle size={18} aria-hidden="true" /></button>}<button type="button" aria-label="Restart song" disabled={!ready} onClick={() => { widget.current?.seekTo(0); setPosition(0); }}><SkipBack size={19} weight="fill" aria-hidden="true" /></button><button type="button" className={playerStyles.play} aria-label={playing ? "Pause song" : "Play song"} disabled={!ready} onClick={() => { if (playing) { widget.current?.pause(); } else { widget.current?.play(); } }}>{playing ? <Pause size={21} weight="fill" aria-hidden="true" /> : <Play size={21} weight="fill" aria-hidden="true" />}</button><button type="button" aria-label="Next song" disabled><SkipForward size={19} weight="fill" aria-hidden="true" /></button><button type="button" aria-label="Repeat song" aria-pressed={repeat} onClick={() => { repeatEnabled.current = !repeat; setRepeat(!repeat); }}><Repeat size={18} aria-hidden="true" /></button></div>
    <a className={styles.soundcloudPrivacy} href="https://soundcloud.com/pages/privacy" target="_blank" rel="noopener noreferrer">SoundCloud privacy policy</a>
    {message && <div className={styles.musicRecovery}><p className={styles.musicHint} role="status">{message}</p><button type="button" onClick={() => { setNativeControls(false); setReady(false); setPlaying(false); setMessage(""); setPosition(0); setDuration(0); setAttempt(value => value + 1); }}>Retry music</button>{!nativeControls && <button type="button" onClick={() => setNativeControls(true)}>Use SoundCloud player</button>}</div>}
  </div>;
}





