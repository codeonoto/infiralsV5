import { usesGamertag } from "./profile-game-stat-kind";
import { libraryGame, type LibraryRecord } from "./profile-games-model";

const storageKey = "infirals-profile-preview-gamertags-v1";

export function readPreviewGamertags(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([id, tag]) => id.length <= 120 && typeof tag === "string" && tag.length <= 60));
  } catch { return {}; }
}

export function savePreviewGamertags(records: LibraryRecord[]) {
  if (typeof window === "undefined") return;
  const tags = { ...readPreviewGamertags(), ...Object.fromEntries(records.filter(record => usesGamertag(libraryGame(record) ?? { category: "" })).map(record => [record.gameId, record.username.trim()])) };
  try { window.localStorage.setItem(storageKey, JSON.stringify(tags)); } catch { /* The shared record still retains the tag when browser storage is unavailable. */ }
}
