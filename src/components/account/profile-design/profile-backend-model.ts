import type { MemberProgress } from "@/lib/member-profile/progress.mjs";
import { defaultProfileTheme, profileCharacters, type ProfileConnection, type ProfileConnectionMap } from "./profile-editor-model";
import { emptyIdentity } from "./profile-identity-model";
import { selectedBlockAvatar, profileAvatarBlocks } from "@/lib/profile-avatar.mjs";
import { musicReference, musicURL } from "../../../lib/member-profile/music.mjs";
import type { ProfileDraft } from "./profile-save-model";
import type { LibraryGame, LibraryRecord } from "./profile-games-model";
import type { NotificationPreferences, DiscordAccount } from "./profile-runtime";

export type Content = {
  posterLayout?: import("@/lib/member-profile/poster-layout.mjs").PosterLayout | null;
  displayName: string; firstName: string; lastName: string; dob: string; bio: string; pronouns: string; location: string;
  avatarAssetId: string | null; avatarPreference: string;
  character: { kind: string; galleryId: string | null; assetId: string | null };
  appearance: { mode: "light" | "dark"; start: string; end: string };
  socialLinks: { provider: string; label: string; url: string }[];
  gamingLinks: { provider: string; handle: string; url: string }[];
  favouriteGameIds: string[]; spotify: { kind: string; id: string } | null;
};
export type BackendRecord = { id: string; gameId: string; libraryGroup?: LibraryRecord["libraryGroup"]; platform?: LibraryRecord["platform"]; game?: LibraryGame; provider: string; gamertag: string; mode: "manual" | "linked"; source?: "steam"; steamImportAvailable?: boolean; completionStatus?: LibraryRecord["completionStatus"]; importedAt?: string; achievementsUnlocked?: number | null; achievementsTotal?: number | null; status: LibraryRecord["status"]; hours: number | null; completion: number | null; rank: string; favorite: boolean };
export type Owner = { posterLayoutsAvailable?: boolean; progress: MemberProgress; defaultAvatarURL?: string; emailPasswordEnabled?: boolean; discord?: DiscordAccount | null; dobChangesUsed?: number; dobCorrectionsAvailable?: boolean; ownerKey: string; exists: boolean; username: string; nextRenameAt: string | null; profileRevision: number; libraryRevision: number; groupsRevision: number; profile: Content; library: BackendRecord[]; preferences: { birthdayWishes: boolean; notifications: NotificationPreferences; revision: number }; connections: { provider: string; label: string; url: string; displayName?: string; verifiedAt: string }[] };
export type Contacts = { revision: number; friends: { targetId: string; username: string; avatarURL?: string; status: string; direction: "incoming" | "outgoing" }[]; blocks: { targetId: string; username?: string; avatarURL?: string }[]; groups: { id: string; name: string; friendIds: string[] }[] };
export function media(id: string | null) { return id ? "/api/profile-media/" + id : ""; }
export function assetId(url: string) { return /^\/api\/profile-media\/([0-9a-f-]{36})$/.exec(url)?.[1] ?? null; }
export function libraryFromBackend(records: BackendRecord[]): LibraryRecord[] { return records.map(({ gamertag, ...record }) => ({ ...record, username: gamertag })); }
export function libraryToBackend(records: LibraryRecord[], saved: BackendRecord[]): BackendRecord[] {
  return records.map(record => ({ id: (record as LibraryRecord & { id?: string }).id ?? saved.find(item => item.gameId === record.gameId)?.id ?? crypto.randomUUID(), gameId: record.gameId, ...(record.libraryGroup?{libraryGroup:record.libraryGroup}:{}), ...(record.platform?{platform:record.platform}:{}), provider: record.provider, gamertag: record.username, mode: "manual", status: record.status, hours: record.hours, completion: record.completion, rank: record.rank, favorite: Boolean(record.favorite) }));
}
export function fromBackend(owner: Owner): ProfileDraft {
  const p = owner.profile;
  const connections = (items: { provider: string; url: string; label?: string; handle?: string }[]): ProfileConnectionMap => Object.fromEntries(items.map(item => {
    const proof = owner.connections.find(proof => proof.provider === item.provider && proof.label === (item.label ?? item.handle) && proof.url === item.url) as (Owner["connections"][number] & Pick<ProfileConnection, "count" | "manualCount" | "countSource" | "subscriberCountHidden" | "statisticsUpdatedAt">) | undefined;
    return [item.provider, { username: item.label ?? item.handle ?? "", url: item.url, ...(proof ? { verified: Boolean(proof.verifiedAt), ...(proof.displayName ? { displayName: proof.displayName } : {}), ...(proof.count !== undefined ? { count: proof.count } : {}), ...(proof.manualCount !== undefined ? { manualCount: proof.manualCount } : {}), ...(proof.countSource ? { countSource: proof.countSource } : {}), ...(proof.subscriberCountHidden !== undefined ? { subscriberCountHidden: proof.subscriberCountHidden } : {}), ...(proof.statisticsUpdatedAt ? { statisticsUpdatedAt: proof.statisticsUpdatedAt } : {}) } : {}) }];
  }));
  return {
    identity: { ...emptyIdentity, displayName: p.displayName, firstName: p.firstName, lastName: p.lastName, dob: p.dob, bio: p.bio, pronouns: p.pronouns, location: p.location, avatar: media(p.avatarAssetId), ...(selectedBlockAvatar(p.avatarPreference) ? { blockAvatar: selectedBlockAvatar(p.avatarPreference)! } : {}) },
    theme: owner.exists ? { ...p.appearance, text: p.appearance.mode === "dark" ? "#fff9e8" : defaultProfileTheme.text } : { ...defaultProfileTheme },
    character: p.character.kind === "gallery" ? profileCharacters.find(item => item.id === p.character.galleryId) ?? { id: "none", name: "No character", category: "Others", src: null } : p.character.kind === "custom" ? { id: "custom", name: "Custom character", category: "Custom", src: media(p.character.assetId) } : { id: "none", name: "No character", category: "Others", src: null },
    socials: connections(p.socialLinks), gaming: connections(p.gamingLinks),
    favorites: p.favouriteGameIds.flatMap(id => { const record = owner.library.find(item => item.id === id); return record ? [record.gameId] : []; }),
    spotify: musicURL(p.spotify),
    posterLayout: p.posterLayout ?? null,
  };
}
export function toBackend(draft: ProfileDraft, owner: Owner): Content {
  const { identity: i, character: c } = draft;
  const avatar = assetId(i.avatar);
  const music = musicReference(draft.spotify);
  return {
    displayName: i.displayName, firstName: i.firstName, lastName: i.lastName, dob: i.dob, bio: i.bio, pronouns: i.pronouns, location: i.location,
    avatarAssetId: avatar, avatarPreference: i.blockAvatar && profileAvatarBlocks.includes(i.blockAvatar) ? `${avatar ? "custom" : "block"}:${i.blockAvatar}` : avatar ? "custom" : "initials",
    character: c.id === "custom" ? { kind: "custom", galleryId: null, assetId: assetId(c.src ?? "") } : c.src ? { kind: "gallery", galleryId: c.id, assetId: null } : { kind: "none", galleryId: null, assetId: null },
    appearance: { mode: draft.theme.mode, start: draft.theme.start, end: draft.theme.end },
    socialLinks: Object.entries(draft.socials).map(([provider, value]) => ({ provider, label: value.username, url: value.url })),
    gamingLinks: Object.entries(draft.gaming).map(([provider, value]) => ({ provider, handle: value.username, url: value.url })),
    // A deleted record is never recreated from a profile draft.
    favouriteGameIds: draft.favorites.flatMap(id => { const record = owner.library.find(item => item.gameId === id); return record ? [record.id] : []; }),
    spotify: music ? { kind: music.kind, id: music.id } : null,
    ...(draft.posterLayout != null || Object.hasOwn(owner.profile, "posterLayout") ? { posterLayout: draft.posterLayout ?? null } : {}),
  };
}


