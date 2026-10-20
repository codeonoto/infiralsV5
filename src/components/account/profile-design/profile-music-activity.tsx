"use client";
import { SpotifyLogoIcon } from "@/components/brand-icons";
import dynamic from "next/dynamic";
import {Dialog} from "radix-ui";
import {ProfileDialogContent,ProfileDialogOverlay} from "./profile-dialog";
import { MusicNotes, ArrowsOut, X } from "@phosphor-icons/react";
import { musicReference } from "../../../lib/member-profile/music.mjs";


import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { useState } from "react";
import { spotifyReference } from "./profile-save-model";
import { ProfileVisitorEmpty } from "./profile-visitor-empty";
import { ProfileEmptyContent } from "./profile-panel-states";
import { CategoryRadar } from "./profile-game-widgets";
import type { LibraryRecord } from "./profile-games-model";
import styles from "./profile-music-activity.module.css";
const ProfileJioSaavnPlayer=dynamic(()=>import("./profile-jiosaavn-player").then(module=>module.ProfileJioSaavnPlayer));
const ProfileSoundCloudPlayer=dynamic(()=>import("./profile-soundcloud-player").then(module=>module.ProfileSoundCloudPlayer));
export function ProfileSpotifyCard({ active = true, spotify = "", visitor = false, onAdd }: { active?: boolean; spotify?: string; visitor?: boolean; onAdd: () => void }) {
 const ref = spotifyReference(spotify);
 const selectedMusic = musicReference(spotify);
 const music = selectedMusic?.kind.startsWith("jiosaavn_") || selectedMusic?.kind.startsWith("soundcloud_") ? selectedMusic : null;
 const [loaded, setLoaded] = useState("");
 if (music?.kind.startsWith("jiosaavn_")) return <ProfileGlassCard variant="custom" className={styles.spotify} aria-label="Profile music">{active && <ProfileJioSaavnPlayer key={music.url} kind={music.kind} id={music.id} active={active} autoPlay={visitor} onChangeMusic={visitor ? undefined : onAdd} />}</ProfileGlassCard>;
 if (music?.kind.startsWith("soundcloud_")) return <ProfileGlassCard variant="custom" className={styles.spotify} aria-label="Profile music">{active && <ProfileSoundCloudPlayer key={music.url} url={music.url} autoPlay={visitor} onChangeMusic={visitor ? undefined : onAdd} />}</ProfileGlassCard>;
 // YouTube remains paused; its original branch is retained in profile-music-providers.disabled.txt.
 if (!music) return <ProfileGlassCard variant="custom" className={styles.spotify} aria-label="Profile music">{visitor ? <ProfileVisitorEmpty title="Music" message="No music selected." icon={<MusicNotes size={28} aria-hidden="true" />} /> : <div className={styles.spotifyEmpty}><h2><MusicNotes size={18} aria-hidden="true" />Music</h2><ProfileEmptyContent title="Choose your music" action="Add music" onAction={onAdd} /></div>}</ProfileGlassCard>;
 return <ProfileGlassCard variant="custom" className={styles.spotify} aria-label="Spotify">{ref && <h2><SpotifyLogoIcon size={18} />Spotify</h2>}{ref ? <div className={styles.playerBody}>{active && loaded === ref.url ? <iframe key={ref.embed} src={ref.embed} title="Selected Spotify music" width="100%" height="152" allow="encrypted-media; fullscreen; picture-in-picture" loading="lazy" style={{ border:0,borderRadius:12 }} /> : <button onClick={() => setLoaded(ref.url)}>Load Spotify player</button>}<a href={ref.url} target="_blank" rel="noopener noreferrer nofollow ugc">Open in Spotify</a></div> : visitor ? <ProfileVisitorEmpty title="Spotify" message="No music selected." icon={<SpotifyLogoIcon size={28} />} /> : <div className={styles.spotifyEmpty}><h2><SpotifyLogoIcon size={18} />Spotify</h2><ProfileEmptyContent title="Choose your music" action="Add music" onAction={onAdd} /></div>}</ProfileGlassCard>;
}
export function ProfileGameActivityCard({ records, onAdd }: { records: LibraryRecord[]; onAdd: () => void }) {
 if (!records.length) return <ProfileGlassCard className={styles.activity} aria-label="Game activities"><ProfileEmptyContent title="Game activities" action="Add games" onAction={onAdd} /></ProfileGlassCard>;
 return <Dialog.Root><ProfileGlassCard className={styles.activity} aria-labelledby="glass-activity-title"><div className={styles.activityHeading}><h2 id="glass-activity-title">Game activities</h2><Dialog.Trigger asChild><button type="button" className={styles.expandActivity} aria-label="Expand game activities" title="Expand game activities"><ArrowsOut size={17} aria-hidden="true"/></button></Dialog.Trigger></div><div className={styles.sharedRadar}><CategoryRadar records={records}/></div></ProfileGlassCard><Dialog.Portal><ProfileDialogOverlay/><ProfileDialogContent className={styles.activityDialog} aria-describedby={undefined}><div className={styles.activityHeading}><Dialog.Title>Game activities</Dialog.Title><Dialog.Close aria-label="Close game activities"><X size={18} aria-hidden="true"/></Dialog.Close></div><div className={styles.expandedRadar}><CategoryRadar records={records}/></div></ProfileDialogContent></Dialog.Portal></Dialog.Root>;
}




