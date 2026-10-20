import type { ProfileDraft } from "./profile-save-model";

export type DraftChoices = Record<string, "mine" | "saved">;
export type DraftConflict = { key: string; label: string; mine: string; saved: string };
const canonical = (value: unknown): unknown => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonical(item)])) : value;
const equal = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
function describe(value: unknown): string {
  if (value === undefined || value === null || value === "") return "Empty";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.join(", ") || "None";
  if (typeof value === "object") {
    const item = value as Record<string, unknown>;
    if (Array.isArray(item.layers)) return (item.layers as { id: string; x: number; y: number; rotation: number }[]).map(layer => `${layer.id}: ${layer.x}, ${layer.y}, ${layer.rotation}°`).join("; ");
    return String(item.username || item.name || item.blockAvatar || item.avatar || (item.start ? `${item.mode}: ${item.start} / ${item.end}` : "None"));
  }
  return String(value);
}

/** Three-way merge: only locally edited fields can compete with remote edits. */
export function mergeProfileDraft(base: ProfileDraft, mine: ProfileDraft, saved: ProfileDraft, choices: DraftChoices = {}) {
  const conflicts: DraftConflict[] = [];
  function pick<T>(key: string, label: string, before: T, local: T, remote: T, same = equal): T {
    if (same(local, before)) return remote;
    if (same(remote, before) || same(local, remote)) return local;
    conflicts.push({ key, label, mine: describe(local), saved: describe(remote) });
    return choices[key] === "saved" ? remote : local;
  }
  const identity = { ...saved.identity };
  const labels = { displayName: "Display name", firstName: "First name", lastName: "Last name", dob: "Date of birth", bio: "Bio", pronouns: "Pronouns", location: "Location" };
  for (const key of Object.keys(labels) as (keyof typeof labels)[]) identity[key] = pick(`identity.${key}`, labels[key], base.identity[key], mine.identity[key], saved.identity[key]);
  const avatar = pick("identity.avatar", "Profile photo", { avatar: base.identity.avatar, blockAvatar: base.identity.blockAvatar }, { avatar: mine.identity.avatar, blockAvatar: mine.identity.blockAvatar }, { avatar: saved.identity.avatar, blockAvatar: saved.identity.blockAvatar });
  Object.assign(identity, avatar);
  function connections(group: "socials" | "gaming") {
    const result: ProfileDraft[typeof group] = {};
    const same = (a: unknown, b: unknown) => {
      const identity = (value: unknown) => { const item = value as { username: string; url: string } | undefined; return item ? { username: item.username, url: item.url } : undefined; };
      return equal(identity(a), identity(b));
    };
    for (const provider of new Set([...Object.keys(base[group]), ...Object.keys(mine[group]), ...Object.keys(saved[group])])) {
      const value = pick(`${group}.${provider}`, `${provider} connection`, base[group][provider], mine[group][provider], saved[group][provider], same);
      if (value) result[provider] = value;
    }
    return result;
  }
  const draft: ProfileDraft = {
    ...saved, identity,
    theme: pick("theme", "Profile colors", base.theme, mine.theme, saved.theme),
    character: pick("character", "Character", base.character, mine.character, saved.character, (a, b) => equal(a && { id: (a as ProfileDraft["character"]).id, src: (a as ProfileDraft["character"]).src }, b && { id: (b as ProfileDraft["character"]).id, src: (b as ProfileDraft["character"]).src })),
    spotify: pick("spotify", "Music", base.spotify, mine.spotify, saved.spotify),
    posterLayout: pick("posterLayout", "Download image layout", base.posterLayout ?? null, mine.posterLayout ?? null, saved.posterLayout ?? null),
    favorites: pick("favorites", "Favorite games", base.favorites, mine.favorites, saved.favorites),
    socials: connections("socials"), gaming: connections("gaming"),
  };
  return { draft, conflicts };
}
