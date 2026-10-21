"use client";
import { musicURL } from "../../../lib/member-profile/music.mjs";

import { MemberAvatar } from "@/components/accounts/member-avatar";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileText } from "@/components/ui/profile-text";
import { ProfileGlassOverview } from "./profile-glass-overview";
import { profileCharacters } from "./profile-editor-model";
import type { ProfileDraft } from "./profile-save-model";

// Only the server's public allowlist reaches this component. Never accept an owner DTO.
type PublicGameDisplay = { favorite?: boolean; libraryGroup?: "story" | "fps"; platformOverride?: "mobile" | "pc"; rank?:string; icon?:string; art?:string; rankSystem?:string; mobile?:boolean; categories?:string[] };
export type ProfilePreview = {
  posterLayout?: import("@/lib/member-profile/poster-layout.mjs").PosterLayout | null;
  progress?: import("@/lib/member-profile/progress.mjs").PublicProgress;
  username: string; displayName: string; bio: string; pronouns: string; location: string;
  avatarURL?: string; characterURL?: string; character?: { galleryId: string }; appearance: ProfileDraft["theme"];
  spotify: { kind: string; id: string } | null;
  connections: { provider: string; label: string; url: string; displayName?: string; verified: boolean; count?: number; manualCount?: number; countSource?: "manual"; subscriberCountHidden?: boolean; statisticsUpdatedAt?: string }[];
  favourites: (PublicGameDisplay & { gameId: string; title: string; category: string; hours: number | null; completion: number | null; rank: string; source: string })[];
  stats: { games: number; hours: number; source: string }; gameActivities: { available: boolean; records?: (PublicGameDisplay & { gameId: string; title: string; category: string; hours: number | null; completion: number | null })[] };
};
export function ProfileSafePreview({ value }: { value: ProfilePreview }) {
  const links = Object.fromEntries(value.connections.filter(link => ["youtube", "instagram", "x", "github", "discord", "linkedin", "twitch", "kick", "website", "spotify"].includes(link.provider)).map(link => [link.provider, { username: link.label, url: link.url }]));
  return <div data-public-preview>
    <p><MemberAvatar username={value.username} avatar={value.avatarURL} size={56} alt="Profile photo" /> <ProfileText>{value.displayName}</ProfileText> · @{value.username}{value.pronouns !== "none" && ` · ${value.pronouns}`}{value.location && ` · ${value.location}`}</p>
    <ProfileGlassOverview progress={value.progress} quote={value.bio} displayName={value.displayName} completedWebsiteTasks={[]} records={[]} character={value.characterURL ? { id: "custom", name: "Custom character", category: "Custom", src: value.characterURL } : profileCharacters.find(item => item.id === value.character?.galleryId) ?? { id: "none", name: "No character", category: "Others", src: null }} socialConnections={links} spotify={musicURL(value.spotify)} visitor active reduceEffects onAdd={() => {}}
      statsPanel={<ProfileGlassCard><h2>Stats</h2><p>{value.stats.games} games · {value.stats.hours} hours</p><p>{value.stats.source}</p></ProfileGlassCard>}
      activityPanel={<ProfileGlassCard><h2>Game activities</h2><p>Game activities are not available yet.</p></ProfileGlassCard>} />
    <ProfileGlassCard><h2>Connections</h2>{value.connections.filter(link => ["discord", "steam", "epic", "xbox", "playstation"].includes(link.provider)).map(link => <p key={link.provider}>{link.provider}: {link.url ? <a href={link.url} target="_blank" rel="noopener noreferrer nofollow ugc">{link.label}</a> : link.label} · {link.verified ? "Ownership verified" : "Unverified"}</p>)}</ProfileGlassCard>
    <ProfileGlassCard><h2>Favourite games</h2>{value.favourites.length ? value.favourites.map(game => <p key={game.gameId}>{game.title} · {game.hours === null ? "Playtime not set" : `${game.hours} hours`}{game.completion !== null && ` · ${game.completion}%`}{game.rank && ` · ${game.rank}`} · {game.source}</p>) : <p>No favourite games selected.</p>}</ProfileGlassCard>
  </div>;
}

