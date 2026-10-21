"use client";
/* eslint-disable @next/next/no-img-element -- Export artwork must retain its exact source and is inlined before capture. */
import { useEffect, useMemo, useRef, type CSSProperties, type Ref, type ReactNode, type ComponentType } from "react";
import { Chewy } from "next/font/google";
import { profileSocialCountFont as numerals } from "./profile-social-count-font";
import { ArrowUpRight, ChartBar, GameController, Globe, Heart, MusicNotes, Pause, Repeat, Shuffle, SkipBack, SkipForward, Sparkle, Trophy, User, UsersThree } from "@phosphor-icons/react";
import { InstagramLogoIcon, LinkedinLogoIcon, TwitchLogoIcon, XLogoIcon, YoutubeLogoIcon, KickLogoIcon, SpotifyLogoIcon, SoundcloudLogoIcon, JioSaavnLogoIcon, DiscordLogoIcon, GithubLogoIcon, SteamLogoIcon, XboxLogoIcon, PlaystationLogoIcon, RiotGamesLogoIcon, EpicGamesLogoIcon } from "@/components/brand-icons";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileText } from "@/components/ui/profile-text";
import { MemberAvatar } from "@/components/accounts/member-avatar";
import { ProfileWebsiteLevel } from "./profile-website-level";
import { ProfileStoryStats, ProfileLibraryGameCard, CategoryRadar } from "./profile-game-widgets";
import { ProfileVerificationBadge, ProfileStatusBadge } from "./profile-verification-badge";
import { ProfileVisitorEmpty } from "./profile-visitor-empty";
import { profileGameCatalog, type LibraryRecord } from "./profile-games-model";
import { posterConnections } from "./profile-poster-connections";
import { posterSocialConnections } from "./profile-poster-socials";
import { renderProfilePoster, type ProfilePoster, type PosterMusicMetadata } from "./profile-poster";
import { resolvePosterLayout, posterAppearance, posterLayerDefaults, posterSocialSize, posterConnectionsSize, posterFavouritesSize, type PosterLayerId } from "@/lib/member-profile/poster-layout.mjs";
import { posterLayerHasContent } from "./profile-poster-visibility";
import { usePosterMusic } from "./use-poster-music";
import social from "./profile-glass-overview.module.css";
import games from "./profile-my-games.module.css";
import styles from "./profile-poster-scene.module.css";
const heading = Chewy({ preload: false, subsets: ["latin"], weight: "400", display: "swap" });
const socialPlatforms = [
  { id: "youtube", name: "YouTube", metric: "Subscribers", color: "#ff4545", Icon: YoutubeLogoIcon },
  { id: "instagram", name: "Instagram", metric: "Followers", color: "#f36c9e", Icon: InstagramLogoIcon },
  { id: "x", name: "X", metric: "Followers", color: "#252525", Icon: XLogoIcon },
  { id: "linkedin", name: "LinkedIn", metric: "Followers", color: "#0a86c3", Icon: LinkedinLogoIcon },
  { id: "twitch", name: "Twitch", metric: "Followers", color: "#9146ff", Icon: TwitchLogoIcon },
];
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
function CardPin({ children }: { children: ReactNode }) { return <span className={styles.pin} aria-hidden="true">{children}</span>; }
function publicRecords(rows: NonNullable<ProfilePoster["gameActivities"]["records"]>): LibraryRecord[] {
  return rows.map(row => { const catalog = profileGameCatalog.find(game => game.id === row.gameId); return { gameId: row.gameId, game: { ...catalog, id: row.gameId, name: row.title, category: row.category, categories: row.categories ?? catalog?.categories, icon: row.icon ?? catalog?.icon ?? "/assets/brand/infirals-icon.png", art: row.art ?? catalog?.art ?? "", rankSystem: row.rankSystem ?? catalog?.rankSystem ?? "", ranked: catalog?.ranked ?? Boolean(row.rank), libraryGroup: row.libraryGroup, platformOverride: row.platformOverride, mobile: row.mobile ?? catalog?.mobile, genre: "", description: "", provider: "", storeUrl: "", isFree: false }, hours: row.hours, completion: row.completion, rank: row.rank ?? "", mode: "manual", username: "", provider: "", status: "Playing" }; });
}
function SocialStrip({ value, style }: {
  value: ProfilePoster; style: CSSProperties;
}) {
  const links = posterSocialConnections(value.connections).map(link => ({ ...(socialPlatforms.find(item => item.id === link.provider) ?? { id: link.provider, name: link.provider, metric: "Followers", color: link.provider === "kick" ? "#53fc18" : "#74864e", Icon: link.provider === "kick" ? KickLogoIcon : Globe }), link }));
  return <ProfileGlassCard className={`${styles.socials} ${social.socialStrip}`} data-poster-layer="front" data-poster-card="socials" data-social-count={links.length} style={{ ...style, ...posterSocialSize(links.length) }} aria-label="Social profiles"><CardPin><UsersThree size={23} weight="duotone"/></CardPin><h2>Social profiles</h2><div className={`${social.socialItems} ${styles.socialItems}`}>
  {links.length ? links.map(({ id, name, metric, color, Icon, link }) => { const count = link.subscriberCountHidden ? "Hidden" : compact.format(link.count!); return <div className={social.socialItem} key={id} style={{ "--social-color": color } as CSSProperties}><strong><span data-poster-social-count className={`${social.socialValue} ${numerals.className}`}>{Array.from(count).map((char, i) => <span className={social.countCharacter} key={i}>{char}</span>)}</span></strong><div className={social.socialLabel}><span className={social.socialLogo} data-provider={id}><Icon size={14}/></span><span>{metric}</span>{link.countSource === "manual" && <ProfileStatusBadge>Manually added</ProfileStatusBadge>}</div><div className={social.socialProgress}><span style={{ width: `${Math.min(100, Math.max(0, (link.count ?? 0) / 100))}%` }}/></div><div className={social.socialAccount}><span>{link.label}</span><ProfileVerificationBadge verified={link.verified}/><ArrowUpRight size={13} aria-label={`${name} profile`}/></div></div>; }) : <ProfileVisitorEmpty title="Social profiles" message="No social profiles added." icon={<Globe size={28}/>}/>}
 </div></ProfileGlassCard>;
}
const connectionIcons: Record<string, ComponentType<{ size?: number }>> = { discord: DiscordLogoIcon, github: GithubLogoIcon, spotify: SpotifyLogoIcon, youtube: YoutubeLogoIcon, instagram: InstagramLogoIcon, x: XLogoIcon, linkedin: LinkedinLogoIcon, twitch: TwitchLogoIcon, kick: KickLogoIcon, riot: RiotGamesLogoIcon, steam: SteamLogoIcon, epic: EpicGamesLogoIcon, xbox: XboxLogoIcon, playstation: PlaystationLogoIcon };
function ConnectionsStrip({ value, style }: { value: ProfilePoster; style: CSSProperties }) {
  const links = posterConnections(value.connections);
  return <ProfileGlassCard className={styles.connections} data-poster-card="connections" style={{ ...style, ...posterConnectionsSize(links.length) }} aria-label="Connections">{links.map(link => { const Logo = connectionIcons[link.provider] ?? Globe; return <span key={link.provider} role="img" aria-label={link.provider} data-poster-connection={link.provider}><Logo size={28}/></span>; })}</ProfileGlassCard>;
}

type MusicMetadata = PosterMusicMetadata;
function MusicCard({ value, metadata, style }: {
  value: ProfilePoster;
  metadata: MusicMetadata | null; style: CSSProperties;
}) {
  const music = value.spotify;
  const provider = metadata?.provider ?? (!music ? "" : music.kind.startsWith("jiosaavn_") ? "JioSaavn" : music.kind.startsWith("soundcloud_") ? "SoundCloud" : music.kind.startsWith("youtube_") ? "YouTube" : music.kind.startsWith("audius_") ? "Audius" : "Spotify");
  const Icon = provider === "SoundCloud" ? SoundcloudLogoIcon : provider === "JioSaavn" ? JioSaavnLogoIcon : provider === "YouTube" ? YoutubeLogoIcon : provider === "Spotify" ? SpotifyLogoIcon : MusicNotes;
  return <ProfileGlassCard className={styles.music} data-poster-layer="back" data-poster-card="music" style={style} aria-label="Profile music"><CardPin><MusicNotes size={23} weight="duotone"/></CardPin><h2>Favorite Music</h2>{music ? <><div className={styles.musicTrack}><div className={styles.musicCover}>{metadata?.artwork ? <img src={metadata.artwork} alt="" width={72} height={72}/> : <Icon size={40}/>}</div><div><strong>{metadata?.title ?? `${provider} ${music.kind.includes("playlist") ? "playlist" : "track"}`}</strong><span>{metadata?.artist || "Loading music details…"}</span></div></div><div className={styles.seek}/><div className={styles.playerControls} aria-hidden="true"><Shuffle size={19}/><SkipBack size={19} weight="fill"/><span><Pause size={21} weight="fill"/></span><SkipForward size={19} weight="fill"/><Repeat size={19}/></div></> : <ProfileVisitorEmpty title="Music" message="No music selected." icon={<MusicNotes size={32}/>}/>}</ProfileGlassCard>;
}
/** An export-only scene: no embedded players or account controls are mounted. */
export default function ProfilePosterScene({ value, font, currentMusic, onReady, onError }: {
  value: ProfilePoster;
  font: string;
  currentMusic: MusicMetadata | null;
  onReady: (blob: Blob) => void;
  onError: (message: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const musicHidden = resolvePosterLayout(value.posterLayout).layers.find(layer => layer.id === "music")!.hidden;
  const music = usePosterMusic(musicHidden ? null : value.spotify, musicHidden ? null : currentMusic);
  useEffect(() => { if (music.error) onError(music.error); }, [music.error, onError]);
  useEffect(() => { if (music.loading || music.error || !root.current)
    return; const controller = new AbortController(); const node = root.current; const timer = setTimeout(() => { controller.abort(); onError("The profile image took too long to load. Try again."); }, 45000); const frame = requestAnimationFrame(() => { void renderProfilePoster(node, controller.signal).then(blob => { if (!controller.signal.aborted)
    onReady(blob); }).catch(error => { if (!controller.signal.aborted)
    onError(error instanceof Error ? error.message : "The profile image could not be created. Try again."); }).finally(() => clearTimeout(timer)); }); return () => { cancelAnimationFrame(frame); clearTimeout(timer); controller.abort(); }; }, [music.loading, music.error, music.metadata, onReady, onError]);
  return <div className={styles.offscreen} aria-hidden="true" inert><ProfilePosterArtwork ref={root} value={value} font={font} metadata={music.metadata}/></div>;
}

/** Shared live composition for the owner arranger and PNG export. */
export function ProfilePosterArtwork({value, font, metadata = null, ref}: {value: ProfilePoster; font: string; metadata?: MusicMetadata | null; ref?: Ref<HTMLDivElement>}) {
  const layout = resolvePosterLayout(value.posterLayout);
  const visible = (id: PosterLayerId) => !layout.layers.find(layer => layer.id === id)!.hidden && posterLayerHasContent(value, id);
  const appearance = posterAppearance(value.appearance, layout);
  const position = (id: PosterLayerId): CSSProperties => { const index = layout.layers.findIndex(layer => layer.id === id), layer = layout.layers[index]; return { left: layer.x, top: layer.y, bottom: "auto", right: "auto", transform: `rotate(${layer.rotation}deg) scale(${layer.scale ?? 1})`, zIndex: 5 + index, width: posterLayerDefaults[id].width, "--poster-surface-alpha": layer.opacity / 100 } as CSSProperties; };
  const records = useMemo(() => publicRecords(value.gameActivities.records ?? []), [value.gameActivities.records]);
  const favourites = useMemo(() => publicRecords(value.favourites.slice(0, 6)), [value.favourites]);
  const mode = appearance.mode;
  const dark = mode === "dark";
  const theme = { "--font-profile-card": font || "Arial, Helvetica, sans-serif", "--profile-theme-start": appearance.start, "--profile-theme-end": appearance.end, "--profile-text-color": dark ? "#fff9e8" : "#30372a", "--profile-muted": dark ? "#c2c9b8" : "#737766", "--profile-accent": dark ? "#d9c562" : "#869653", "--profile-track": dark ? "#ffffff20" : "#929d6b25", "--profile-control-bg": dark ? "#ffffff0b" : "#fffdf550", "--profile-control-border": dark ? "#ffffff25" : "#a6a88b30", "--poster-surface": dark ? "42, 51, 46" : "255, 253, 244", "--profile-glass-background": "rgba(var(--poster-surface),var(--poster-surface-alpha,.92))", "--profile-glass-border": dark ? "#ffffff26" : "#ffffffb0" } as CSSProperties;
  return <div ref={ref} className={styles.scene} style={theme} data-profile-theme={mode} data-has-character={visible("character")}>
  <div className={styles.pattern} data-poster-pattern style={{ opacity: layout.patternOpacity / 100 }} aria-hidden="true"/>
  <header className={styles.brand}><div><img src="/brand/infirals-original.png" width={48} height={48} alt=""/><strong>INFIRALS</strong></div><p>Make yours on <strong>infirals.in</strong><ArrowUpRight size={18}/></p></header>
  <div className={`${styles.headline} ${heading.className}`} data-poster-title data-poster-layer="back"><ProfileText>{value.displayName}</ProfileText></div>
  {visible("favourites") && <ProfileGlassCard className={`${styles.favourites} ${games.workspace}`} data-game-layout="split" data-poster-layer="back" data-poster-card="favourites" style={{...position("favourites"), ...posterFavouritesSize(favourites.length), "--poster-favourite-count": favourites.length} as CSSProperties} aria-label="Favourite games"><CardPin><Heart size={23} weight="duotone"/></CardPin><h2 className={styles.favouriteLabel}>Favourite games</h2><div className={`${games.gameGroup} ${styles.favouriteRows}`}>{favourites.length ? favourites.map((record, index) => <div key={record.gameId} className={styles.favourite} data-slot={index + 1}><ProfileLibraryGameCard record={record} maxHours={Math.max(1, ...favourites.map(r => r.hours ?? 0))} position={index + 1} visitor/></div>) : <ProfileVisitorEmpty title="Favourite games" message="No favourite games selected." icon={<GameController size={30}/>}/>}</div></ProfileGlassCard>}
  {visible("socials") && <SocialStrip value={value} style={position("socials")}/>}
  {visible("activities") && <div className={styles.activities} data-poster-layer="front" data-poster-card="activities" style={position("activities")}><ProfileGlassCard><CardPin><GameController size={23} weight="duotone"/></CardPin><h2>Game activities</h2>{records.length && value.gameActivities.available ? <CategoryRadar records={records}/> : <ProfileVisitorEmpty title="Game activities" message={value.gameActivities.available ? "No games added." : "Game activities unavailable."} icon={<ChartBar size={32}/>}/>}</ProfileGlassCard></div>}
  {visible("music") && <MusicCard value={value} metadata={metadata} style={position("music")}/>}
  {visible("character") && <img className={styles.character} data-poster-layer="character" data-poster-character data-poster-card="character" style={position("character")} src={value.characterURL} width={680} height={1130} alt="Selected character"/>}
  {visible("levels") && <div className={styles.levels} data-poster-layer="front" data-poster-card="levels" style={position("levels")}><CardPin><Trophy size={23} weight="duotone"/></CardPin>{value.progress ? <ProfileWebsiteLevel progress={value.progress}/> : <ProfileGlassCard><ProfileVisitorEmpty title="Levels" message="Level unavailable." icon={<Sparkle size={28}/>}/></ProfileGlassCard>}</div>}
  {visible("stats") && <div className={styles.stats} data-poster-layer="front" data-poster-card="stats" style={position("stats")}>{records.length && value.gameActivities.available ? <ProfileStoryStats records={records} variant="overview"/> : <ProfileGlassCard><ProfileVisitorEmpty title="Stats" message={value.gameActivities.available ? "No games added." : "Stats unavailable."} icon={<ChartBar size={30}/>}/></ProfileGlassCard>}<CardPin><ChartBar size={23} weight="duotone"/></CardPin></div>}
  {visible("identity") && <ProfileGlassCard className={styles.identity} data-poster-layer="front" data-poster-card="identity" style={position("identity")}><CardPin><User size={23} weight="duotone"/></CardPin><div className={styles.identityTop}><MemberAvatar username={value.username} avatar={value.avatarURL} size={58}/><div><h1 data-long-name={value.displayName.length > 25}><ProfileText>{value.displayName}</ProfileText></h1><span>@{value.username}</span></div></div>{value.bio && <p><ProfileText>{value.bio}</ProfileText></p>}</ProfileGlassCard>}
  {visible("connections") && <ConnectionsStrip value={value} style={position("connections")}/>}
  <footer className={styles.footer}><span className={styles.profileURL}><Globe size={18}/><span>infirals.in/u/<strong>{value.username}</strong></span><ArrowUpRight size={19}/></span></footer>
 </div>;
}
