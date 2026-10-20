"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Dialog, Popover } from "radix-ui";
import { ArrowUpRight, ArrowsOut, Check, GameController, MusicNotes, Pause, Play, Plus, SkipBack, SkipForward, Star, X } from "@phosphor-icons/react";
import { DiscordLogoIcon, GithubLogoIcon, InstagramLogoIcon, SpotifyLogoIcon, SteamLogoIcon, XboxLogoIcon, XLogoIcon, YoutubeLogoIcon } from "@/components/brand-icons";
import { ProfileCardComponent } from "@/components/ui/profile-card-component";
import { ActivityGraph } from "@/components/ui/activitygraph";
import type { GameProgress } from "./dashboard-model";
import { categoryShares, type DashboardGame } from "./overview-model";
import styles from "./profile-overview.module.css";

const platforms = [
  { id: "steam", label: "Steam", Icon: SteamLogoIcon },
  { id: "xbox", label: "Xbox", Icon: XboxLogoIcon },
  { id: "epic", label: "Epic Games", Icon: GameController },
  { id: "spotify", label: "Spotify", Icon: SpotifyLogoIcon },
  { id: "youtube", label: "YouTube", Icon: YoutubeLogoIcon },
];
const socials = [
  { id: "discord", label: "Discord", Icon: DiscordLogoIcon },
  { id: "instagram", label: "Instagram", Icon: InstagramLogoIcon },
  { id: "x", label: "X", Icon: XLogoIcon },
  { id: "github", label: "GitHub", Icon: GithubLogoIcon },
];
const tracks = [
  { name: "Night shift", artist: "Sample track", duration: 185 },
  { name: "Skyward", artist: "Sample track", duration: 204 },
  { name: "Focus mode", artist: "Sample track", duration: 167 },
  { name: "One more round", artist: "Sample track", duration: 192 },
];
function time(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }

function SpotifyPreview({ active }: { active: boolean }) {
  const [index, setIndex] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [queued, setQueued] = useState([1, 2]);
  const track = tracks[index];
  const atEnd = position >= track.duration;
  useEffect(() => {
    if (!playing || atEnd || !active) return;
    const timer = window.setInterval(() => setPosition(value => Math.min(track.duration, value + 1)), 1000);
    return () => window.clearInterval(timer);
  }, [playing, track.duration, atEnd, active]);
  function select(next: number) { setIndex(next); setPosition(0); }
  return <ProfileCardComponent tone="sage" className={`${styles.card} ${styles.spotify}`} aria-label="Spotify preview">
    <div className={styles.cardHeading}><h2><SpotifyLogoIcon size={19} />Spotify</h2><span className={styles.sample}>Preview</span></div>
    <div className={styles.nowPlaying}><div className={styles.album}><MusicNotes size={38} aria-hidden="true" /></div><div><span className={styles.eyebrow}>Selected track</span><h3>{track.name}</h3><p>{track.artist}</p><div className={styles.playControls}><button aria-label="Previous preview track" onClick={() => select((index + tracks.length - 1) % tracks.length)}><SkipBack size={17} aria-hidden="true" /></button><button className={styles.play} aria-label={playing && !atEnd ? "Pause preview progress" : "Play preview progress"} onClick={() => { if (atEnd) setPosition(0); setPlaying(current => atEnd ? true : !current); }}>{playing && !atEnd ? <Pause size={17} weight="fill" aria-hidden="true" /> : <Play size={17} weight="fill" aria-hidden="true" />}</button><button aria-label="Next preview track" onClick={() => select((index + 1) % tracks.length)}><SkipForward size={17} aria-hidden="true" /></button></div></div></div>
    <label className={styles.seek}><span className={styles.srOnly}>Preview song progress</span><input type="range" min={0} max={track.duration} value={position} onChange={event => setPosition(Number(event.target.value))} /><span>{time(position)}<span>{time(track.duration)}</span></span></label>
    <div className={styles.queue}>{queued.map((trackIndex, queueIndex) => <button key={queueIndex} onClick={() => select(trackIndex)} aria-label={`Select queued preview track ${tracks[trackIndex].name}`}><span>{String(queueIndex + 1).padStart(2, "0")}</span>{tracks[trackIndex].name}<Play size={12} aria-hidden="true" /></button>)}</div>
    <button className={styles.textButton} onClick={() => setQueued(([, second]) => [second, (second + 1) % tracks.length])}><Plus size={14} aria-hidden="true" />Add next song</button>
    <span className={styles.sample}>Simulated controls. No audio playback.</span>
  </ProfileCardComponent>;
}

type ConnectionItem = typeof platforms[number];
function ConnectionCollection({ title, items, onManage, onSelect, social = false }: { title: string; items: ConnectionItem[]; onManage: () => void; onSelect: (id: string) => void; social?: boolean }) {
  function rows(full: boolean) {
    return <div className={styles.connectionRows}>{(full ? items : items.slice(0, 3)).map(({ id, label, Icon }) => <button key={id} className={styles.connectionRow} onClick={() => onSelect(id)}><span className={styles.platformIcon}><Icon size={19} aria-hidden="true" /></span><span><strong>{label}</strong><small>{social ? "Sample profile" : "Connected preview"}</small></span><ArrowUpRight size={14} aria-hidden="true" /></button>)}</div>;
  }
  return <ProfileCardComponent className={`${styles.card} ${social ? styles.socials : styles.connections}`} aria-label={title}>
    <div className={styles.cardHeading}><h2>{title}</h2><button className={styles.roundButton} aria-label={`Manage ${title.toLowerCase()} preview`} onClick={onManage}><Plus size={16} aria-hidden="true" /></button></div>
    {items.length ? rows(false) : <p className={styles.emptyText}>Add {social ? "a social profile" : "a connection"} to make this space yours.</p>}
    <div className={styles.collectionFooter}><span>{items.length} {social ? "profiles" : "connections"}</span>{items.length > 3 && <Popover.Root><Popover.Trigger className={styles.roundButton} aria-label={`Expand all ${title.toLowerCase()}`}><ArrowsOut size={17} aria-hidden="true" /></Popover.Trigger><Popover.Portal><Popover.Content className={styles.expandedCollection} side="top" align="end" sideOffset={8} collisionPadding={16} aria-label={`All ${title.toLowerCase()}`}><ProfileCardComponent className={styles.expandedCard}><div className={styles.panelHeading}><h2>{title}</h2><Popover.Close aria-label={`Close expanded ${title.toLowerCase()}`}><X size={18} aria-hidden="true" /></Popover.Close></div>{rows(true)}<span className={styles.sample}>Design preview connections.</span></ProfileCardComponent></Popover.Content></Popover.Portal></Popover.Root>}</div>
  </ProfileCardComponent>;
}

export function ProfileOverview({ active, catalog, selectedIds, progress, asset, displayName, empty, reduceEffects, onSelectionChange, onGameClick, onArtwork }: {
  active: boolean;
  catalog: DashboardGame[];
  selectedIds: string[];
  progress: Record<string, GameProgress>;
  asset: string;
  displayName: string;
  empty: boolean;
  reduceEffects: boolean;
  onSelectionChange: (ids: string[]) => void;
  onGameClick: (id: string) => void;
  onArtwork: () => void;
}) {
  const [connected, setConnected] = useState(["steam", "xbox", "spotify", "youtube"]);
  const [socialIds, setSocialIds] = useState(socials.map(item => item.id));
  const [editor, setEditor] = useState<"games" | "connections" | "socials" | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const games = empty ? [] : selectedIds.flatMap(id => { const game = catalog.find(item => item.id === id); return game ? [game] : []; });
  const favourite = games[0];
  const hasSpotify = !empty && connected.includes("spotify");
  const hasYoutube = !empty && connected.includes("youtube");
  const visibleConnections = empty ? [] : platforms.filter(item => connected.includes(item.id));
  const visibleSocials = empty ? [] : socials.filter(item => socialIds.includes(item.id));
  function toggle(id: string, list: string[], update: (ids: string[]) => void) { update(list.includes(id) ? list.filter(item => item !== id) : [...list, id]); }
  return <>
    <div className={styles.grid} data-reduce-effects={reduceEffects} data-spotify={hasSpotify} data-youtube={hasYoutube}>
      <ProfileCardComponent tone="yellow" className={`${styles.card} ${styles.spotlight}`} aria-label="Favourite game spotlight">
        {favourite ? <><div className={styles.spotlightCopy}><span className={styles.gamePill}>Your favourite game</span><h2>{favourite.name}</h2><span className={styles.category}>{favourite.category} · {favourite.genre}</span><p>{favourite.description}</p><div className={styles.rating} aria-label="Your game rating">{[1, 2, 3, 4, 5].map(value => <button key={value} aria-label={`Rate ${favourite.name} ${value} stars`} aria-pressed={ratings[favourite.id] === value} onClick={() => setRatings(current => ({ ...current, [favourite.id]: value }))}><Star size={17} weight={value <= (ratings[favourite.id] ?? 0) ? "fill" : "regular"} aria-hidden="true" /></button>)}<span>{ratings[favourite.id] ? `${ratings[favourite.id]}/5` : "Your rating"}</span></div><button className={styles.stats} onClick={() => onGameClick(favourite.id)} aria-label={`Edit ${favourite.name} stats`}><span><strong>{progress[favourite.id].completion}%</strong>Completion</span><span><strong>{progress[favourite.id].playtime ? `${progress[favourite.id].playtime} h` : "—"}</strong>Playtime</span></button></div>{favourite.id === "valorant" && asset !== "none" ? <Image className={styles.character} src={`/assets/profile-design/${asset}.webp`} alt={`${asset === "jett" ? "Jett" : "Killjoy"} from VALORANT`} width={460} height={780} unoptimized priority /> : <Image className={styles.spotlightCover} src={favourite.art} alt={`${favourite.name} artwork`} width={320} height={300} unoptimized />}<button className={styles.artButton} onClick={favourite.id === "valorant" ? onArtwork : () => setEditor("games")} aria-label="Change favourite game artwork"><ArrowUpRight size={16} aria-hidden="true" /></button></> : <div className={styles.spotlightEmpty}><GameController size={34} aria-hidden="true" /><h2>Your next favourite.</h2><p>Add a game to start your player space.</p><button className={styles.pillButton} onClick={() => setEditor("games")}><Plus size={17} aria-hidden="true" />Add a game</button></div>}
      </ProfileCardComponent>
      <ProfileCardComponent className={`${styles.card} ${styles.graphCard}`}><ActivityGraph data={categoryShares(games)} onAddGame={() => setEditor("games")} reduceEffects={reduceEffects} /><span className={styles.sample}>Share of added games</span></ProfileCardComponent>
      {hasSpotify && <SpotifyPreview active={active} />}
      <ConnectionCollection title="Socials" social items={visibleSocials} onManage={() => setEditor("socials")} onSelect={() => setEditor("socials")} />
      <ConnectionCollection title="Connections" items={visibleConnections} onManage={() => setEditor("connections")} onSelect={() => setEditor("connections")} />
      <ProfileCardComponent className={`${styles.card} ${styles.favourites}`} aria-label="User favourite games"><div className={styles.cardHeading}><h2>Favourite games</h2><button className={styles.roundButton} aria-label="Manage favourite games" onClick={() => setEditor("games")}><Plus size={17} aria-hidden="true" /></button></div>{games.length ? <div className={styles.gameTiles}>{games.map(game => <button key={game.id} className={styles.gameTile} onClick={() => onGameClick(game.id)} aria-label={`Open ${game.name} game menu`}><Image className={game.id === "valorant" ? styles.valorantTileArt : undefined} src={game.id === "valorant" ? "/assets/profile-design/jett.webp" : game.art} alt="" width={100} height={110} unoptimized /><span><strong>{game.name}</strong><small>{progress[game.id].completion}% completion · {progress[game.id].playtime ? `${progress[game.id].playtime} h` : "Time not set"}</small><em>{game.category}</em></span></button>)}</div> : <div className={styles.favouritesEmpty}><p>No games added yet.</p><button className={styles.pillButton} onClick={() => setEditor("games")}><Plus size={16} aria-hidden="true" />Add a game</button></div>}<span className={styles.sample}>Manual sample stats</span></ProfileCardComponent>
      {hasYoutube && <ProfileCardComponent className={`${styles.card} ${styles.youtube}`} aria-label="Connected YouTube channel preview"><div className={styles.channelLogo}><YoutubeLogoIcon size={34} /></div><div><h2>{displayName}&apos;s channel</h2><span className={styles.sample}>Connected YouTube preview</span><div className={styles.channelStats}><span><strong>—</strong>Subs</span><span><strong>—</strong>Views</span><span><strong>—</strong>Videos</span></div></div><button className={styles.roundButton} aria-label="Manage YouTube channel preview" onClick={() => setEditor("connections")}><ArrowUpRight size={19} aria-hidden="true" /></button></ProfileCardComponent>}
    </div>
    <Dialog.Root open={editor !== null} onOpenChange={open => { if (!open) setEditor(null); }}><Dialog.Portal><ProfileDialogOverlay className={styles.editorOverlay} /><ProfileDialogContent className={styles.editor} aria-describedby="overview-editor-description"><div className={styles.panelHeading}><Dialog.Title>{editor === "games" ? "Your games" : editor === "socials" ? "Social profiles" : "Account connections"}</Dialog.Title><Dialog.Close aria-label="Close preview editor"><X size={20} aria-hidden="true" /></Dialog.Close></div><Dialog.Description id="overview-editor-description">{editor === "games" ? "Choose the games shown on your dashboard. The first game is your spotlight." : "Choose connected and disconnected sample states. This does not link a real account."}</Dialog.Description><div className={styles.editorOptions}>{editor === "games" ? catalog.map(game => <label key={game.id}><Image src={game.id === "valorant" ? "/assets/profile-design/jett.webp" : game.art} alt="" width={46} height={46} unoptimized /><span><strong>{game.name}</strong><small>{game.category}</small></span><input type="checkbox" checked={!empty && selectedIds.includes(game.id)} onChange={() => toggle(game.id, empty ? [] : selectedIds, onSelectionChange)} /></label>) : (editor === "socials" ? socials : platforms).map(({ id, label, Icon }) => <label key={id}><Icon size={24} aria-hidden="true" /><span><strong>{label}</strong><small>{(editor === "socials" ? socialIds : connected).includes(id) ? "Connected preview" : "Disconnected preview"}</small></span><input type="checkbox" checked={(editor === "socials" ? socialIds : connected).includes(id)} onChange={() => editor === "socials" ? toggle(id, socialIds, setSocialIds) : toggle(id, connected, setConnected)} /></label>)}</div><Dialog.Close className={styles.doneButton}>Done <Check size={17} aria-hidden="true" /></Dialog.Close></ProfileDialogContent></Dialog.Portal></Dialog.Root>
  </>;
}
