import { blockAvatarURL } from "../../../lib/profile-avatar.mjs";
import type { ProfileIdentity } from "./profile-identity-model";
import { validBio } from "./profile-identity-model";
import { musicReference } from "../../../lib/member-profile/music.mjs";
export { musicReference } from "../../../lib/member-profile/music.mjs";
import { validProfileDob } from "../../../lib/member-profile/age.mjs";
import type { ProfileCharacter, ProfileConnectionMap, ProfileTheme } from "./profile-editor-model";

export type ProfileDraft = { identity: ProfileIdentity; theme: ProfileTheme; character: ProfileCharacter; socials: ProfileConnectionMap; gaming: ProfileConnectionMap; favorites: string[]; spotify: string; posterLayout?: import("@/lib/member-profile/poster-layout.mjs").PosterLayout | null };

export function spotifyReference(value: string): { url: string; embed: string } | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.hostname !== "open.spotify.com" || url.port || url.username || url.password) return null;
    const match = url.pathname.match(/^\/(track|playlist)\/([A-Za-z0-9]{22})\/?$/);
    if (!match) return null;
    return { url: `https://open.spotify.com/${match[1]}/${match[2]}`, embed: `https://open.spotify.com/embed/${match[1]}/${match[2]}` };
  } catch { return null; }
}

export function identityError(identity: ProfileIdentity, today = new Date().toISOString().slice(0, 10)): string {
  if (Array.from(identity.displayName.trim()).length < 3 || Array.from(identity.displayName.trim()).length > 60) return "Enter a Display name with 3–60 characters.";
  if (!validProfileDob(identity.dob, today)) return "Choose a valid Date of birth that is not in the future.";
  if (Array.from(identity.firstName).length > 60 || Array.from(identity.lastName).length > 60 || Array.from(identity.location).length > 80) return "Check the name and location limits.";
  if (!validBio(identity.bio)) return "Bio must stay within 50 words and 250 characters.";
  return "";
}

// Deliberately enumerate visitor-safe fields. Private names/DOB never leave this boundary.
export function publicProfile(draft: ProfileDraft, libraryIds: string[]) {
  const connections = (values: ProfileConnectionMap, allowed: string[]): ProfileConnectionMap => Object.fromEntries(Object.entries(values).filter(([id]) => allowed.includes(id)).map(([id, value]) => [id, { username:value.username, url:value.url, ...(value.verificationExample === true ? { verificationExample:true } : {}) }]));
  return { displayName: draft.identity.displayName, bio: draft.identity.bio, pronouns: draft.identity.pronouns, location: draft.identity.location, avatar: draft.identity.avatar || blockAvatarURL(draft.identity.blockAvatar), theme: { start:draft.theme.start, end:draft.theme.end, text:draft.theme.text, mode:draft.theme.mode }, character: { id:draft.character.id, name:draft.character.name, category:draft.character.category, src:draft.character.src }, socials: connections(draft.socials,["youtube","instagram","x","github","discord","linkedin","website","twitch","kick","spotify"]), gaming: connections(draft.gaming,["riot","steam","epic","xbox","playstation"]), favorites: [...new Set(draft.favorites)].filter(id => libraryIds.includes(id)).slice(0, 6), spotify: musicReference(draft.spotify)?.url ?? "" };
}

