import {snapshotKey} from "./profile-dirty-state";
import type { ProfileDraft } from "./profile-save-model";

export const automaticFields = (draft: ProfileDraft) => ({ theme: draft.theme, socials: draft.socials, gaming: draft.gaming, favorites: draft.favorites });

// Provider verification and live statistics are server-derived, never profile edits.
export function automaticProfileKey(draft: ProfileDraft) {
  const identities = (values: ProfileDraft["socials"]) => Object.fromEntries(Object.entries(values).map(([provider, value]) => [provider, { username: value.username, url: value.url }]));
  return snapshotKey({ ...automaticFields(draft), socials: identities(draft.socials), gaming: identities(draft.gaming) });
}

export function profileSaveCandidate(draft: ProfileDraft, saved: ProfileDraft, scope: "identity" | "character" | "music" | "poster" | "automatic") {
  if (scope === "identity") return { ...saved, identity: draft.identity };
  if (scope === "character") return { ...saved, character: draft.character };
  if (scope === "music") return { ...saved, spotify: draft.spotify };
  if (scope === "poster") return { ...saved, posterLayout: draft.posterLayout ?? null };
  return { ...saved, ...automaticFields(draft) };
}

export function sameCharacter(a: ProfileDraft["character"], b: ProfileDraft["character"]) {
  return a.id === b.id && a.src === b.src;
}
