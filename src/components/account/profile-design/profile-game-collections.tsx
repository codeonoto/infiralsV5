"use client";

import type { CSSProperties } from "react";
import { ArrowUpRight, Globe, Heart, LinkSimple } from "@phosphor-icons/react";
import { YoutubeLogoIcon, InstagramLogoIcon, XLogoIcon, LinkedinLogoIcon, TwitchLogoIcon, KickLogoIcon, GithubLogoIcon, DiscordLogoIcon, SpotifyLogoIcon, EpicGamesLogoIcon, PlaystationLogoIcon, RiotGamesLogoIcon, SteamLogoIcon, XboxLogoIcon } from "@/components/brand-icons";
import { ProfileVerificationBadge } from "./profile-verification-badge";
import { ProfileVisitorEmpty } from "./profile-visitor-empty";
import { ProfileEmptyContent } from "./profile-panel-states";
import gameStyles from "./profile-my-games.module.css";
import { ProfileLibraryGameCard } from "./profile-game-widgets";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import type { ProfileConnectionMap } from "./profile-editor-model";
import { type LibraryRecord } from "./profile-games-model";
import { belongsInSocialHub } from "./profile-connection-categories";
import styles from "./profile-game-collections.module.css";

const platforms = [
  { id: "discord", name: "Discord", Icon: DiscordLogoIcon, color: "#5865f2", paint: "#e2e4fa" },
  { id: "spotify", name: "Spotify", Icon: SpotifyLogoIcon, color: "#168a48", paint: "#dcebdc" },
  { id: "github", name: "GitHub", Icon: GithubLogoIcon, color: "#30332c", paint: "#e5e2d6" },
  { id: "kick", name: "Kick", Icon: KickLogoIcon, color: "#53fc18", paint: "#283126" },
  { id: "youtube", name: "YouTube", Icon: YoutubeLogoIcon, color: "#ff0033", paint: "#ffe4e9" },
  { id: "instagram", name: "Instagram", Icon: InstagramLogoIcon, color: "#c13584", paint: "#f7e0ee" },
  { id: "x", name: "X", Icon: XLogoIcon, color: "#30332c", paint: "#e5e2d6" },
  { id: "linkedin", name: "LinkedIn", Icon: LinkedinLogoIcon, color: "#0a66c2", paint: "#dce8f8" },
  { id: "twitch", name: "Twitch", Icon: TwitchLogoIcon, color: "#9146ff", paint: "#eee2ff" },
  { id: "website", name: "Website", Icon: Globe, color: "#74864e", paint: "#e4e9d6" },
  { id: "riot", name: "Riot Games", Icon: RiotGamesLogoIcon, color: "#cf3f46", paint: "#f3dbd6" },
  { id: "steam", name: "Steam", Icon: SteamLogoIcon, color: "#263d50", paint: "#dce4e5" },
  { id: "epic", name: "Epic Games", Icon: EpicGamesLogoIcon, color: "#30332c", paint: "#e5e2d6" },
  { id: "xbox", name: "Xbox", Icon: XboxLogoIcon, color: "#347733", paint: "#dce7d0" },
  { id: "playstation", name: "PlayStation", Icon: PlaystationLogoIcon, color: "#285d98", paint: "#dae3ef" },
];


export function profileCollectionConnections(connections: ProfileConnectionMap, socialConnections: ProfileConnectionMap) {
 return { ...connections, ...Object.fromEntries(Object.entries(socialConnections).filter(([id,value])=>!belongsInSocialHub(id,value))) };
}
export function ProfileGameCollections({ displayName, connections, socialConnections = {}, selectedIds, records, onAdd, visitor = false }: { visitor?: boolean; displayName: string; socialConnections?: ProfileConnectionMap; connections: ProfileConnectionMap; onConnectionsChange: (connections: ProfileConnectionMap) => void; selectedIds: string[]; records: LibraryRecord[]; onEditGame: (id: string) => void; onAdd: (section: string) => void }) {
 const visibleConnections: ProfileConnectionMap = profileCollectionConnections(connections, socialConnections);
 const connectionPlatforms = [...platforms,...Object.keys(visibleConnections).filter(id=>!platforms.some(item=>item.id===id)).map(id=>({id,name:id.charAt(0).toUpperCase()+id.slice(1),Icon:Globe,color:"#74864e",paint:"#e4e9d6"}))];
 const maxHours = Math.max(1,...records.map(record => record.hours ?? 0));
  const username = displayName.replace(/\s+/g, "");
  return <section className={styles.collections} data-visitor={visitor} aria-label="Connections and favourite games">
    <ProfileGlassCard className={styles.connections} aria-label="Connections">
      {Object.keys(visibleConnections).length > 0 && <h2 id="profile-connections-title">Connections</h2>}
      <div className={styles.connectionRows}>{Object.keys(visibleConnections).length === 0 && (visitor ? <ProfileVisitorEmpty title="Connections" message="No connections added." icon={<LinkSimple size={28} />} /> : <ProfileEmptyContent title="Connections" action="Add connections" onAction={() => onAdd("public-profile:connections")} />)}{connectionPlatforms.filter(item => visibleConnections[item.id]).map(({ id, name, Icon, color, paint }) => <div className={styles.connectionRow} key={id} style={{ "--connection-color": color, "--connection-paint": paint } as CSSProperties}>
        <span className={styles.platformLogo}><Icon size={30} aria-hidden="true" /></span>
        {visitor ? <div className={styles.connectionIdentity}><strong>{name}<ProfileVerificationBadge verified={visibleConnections[id]?.verified} /></strong><span>{visibleConnections[id]?.displayName || visibleConnections[id]?.username || username}</span></div> : <button className={styles.connectionIdentity} onClick={() => onAdd("public-profile:connections")} aria-label={`Edit ${name} username and profile link`}><strong>{name}<ProfileVerificationBadge example={visibleConnections[id]?.verificationExample} verified={visibleConnections[id]?.verified} /></strong><span>{visibleConnections[id]?.displayName || visibleConnections[id]?.username || username}</span></button>}
        {visibleConnections[id]?.url ? <a className={styles.profileLink} href={visibleConnections[id].url} target="_blank" rel="noopener noreferrer nofollow ugc" aria-label={`Open ${name} profile`}><ArrowUpRight size={15} aria-hidden="true" /></a> : !visitor && <button className={styles.profileLink} onClick={() => visitor ? undefined : onAdd("public-profile:connections")} aria-label={`Add ${name} profile link`}><ArrowUpRight size={15} aria-hidden="true" /></button>}
      </div>)}</div>
    </ProfileGlassCard>
    <ProfileGlassCard className={`${styles.favourites} ${gameStyles.workspace} ${gameStyles.favoriteLibrary}`} data-game-layout="split" aria-label="Favourite games">
      {selectedIds.some(id => records.some(record => record.gameId === id)) ? <>      <div className={styles.favouriteHeading}><h2 id="profile-favourites-title">Favourite games</h2></div>
      <div className={`${styles.gameGrid} ${gameStyles.gameGroup} ${gameStyles.favoriteGrid}`}>{Array.from({ length: 6 }, (_, index) => { const record = records.find(record => record.gameId === selectedIds[index]); return record ? <ProfileLibraryGameCard key={record.gameId} record={record} maxHours={maxHours} position={index+1} visitor={visitor} /> : <div key={"slot-"+index} aria-hidden="true" />; })}</div>
</> : visitor ? <ProfileVisitorEmpty title="Favourite games" message="No favourite games selected." icon={<Heart size={28} />} /> : <ProfileEmptyContent title="Favourite games" action="Choose favourites" onAction={() => onAdd("public-profile:appearance")} />}
    </ProfileGlassCard>
  </section>;
}




