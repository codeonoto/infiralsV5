import "server-only";
import { cache } from "react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { teamLogos } from "@/content/editorial/team-logos";
import activeEventArtwork from "./active-event-artwork.json";
import { additionalEventArtwork } from "./additional-event-artwork";
import ffmaxArtwork from "./ffmax-artwork.json";
import migratedArtwork from "./migrated-artwork.json";
import migratedLocalArtwork from "./migrated-local-artwork.json";
import pubgmArtwork from "./pubgm-artwork.json";
import { esportsMediaName, readEsportsImage } from "./media-storage";
import type { StudioDocument } from "./studio-model";
import { publishedStudioRecords, studioActor, studioRepository } from "./studio-server";

/* ------------------------------------------------------------------ *
 * Esports team directory                                              *
 * The Article Room's Team/Creator block picks teams from the esports  *
 * studio data instead of retyping names, codes and rosters.           *
 * Published events come first; the signed-in account's current studio *
 * records are appended when that account may open the studio.         *
 * ------------------------------------------------------------------ */

export type EsportsDirectoryPlayer = { name: string; role: string; isIgl: boolean };
export type EsportsDirectoryTeam = {
  id: string;
  name: string;
  code: string;
  game: string;
  eventId: string;
  eventName: string;
  /** Site path such as `/dev/esports-studio-media/<hash>.webp`; empty when no logo is set. */
  logoSrc: string;
  /** Surface colour chosen for the logo, e.g. `#f5f0e6`; empty when unset. */
  logoBackground: string;
  /** Non-staff roster entries in roster order; staff members are excluded. */
  players: EsportsDirectoryPlayer[];
};
export type EsportsTeamDirectoryState = { teams: EsportsDirectoryTeam[]; available: boolean };

export type EsportsLogoExtension = "webp" | "png" | "jpg" | "svg";
export type EsportsLogoAsset = { bytes: Buffer; extension: EsportsLogoExtension };

const studioMediaPrefix = "/dev/esports-studio-media/";
const artworkPrefix = "/dev/esports-artwork/";
const artworkMaps = [activeEventArtwork, ffmaxArtwork, pubgmArtwork, additionalEventArtwork] as Record<string, string>[];
const migratedArtworkFiles = migratedArtwork as Record<string, string>;
const migratedLocalFiles = migratedLocalArtwork as Record<string, string>;
const imageExtensions: Record<string, EsportsLogoExtension> = { webp: "webp", png: "png", jpg: "jpg", jpeg: "jpg", svg: "svg" };
const playerLimit = 30;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

/** Same rule the studio model uses: only reviewed site asset paths, never data URLs or external hosts. */
function siteAsset(value: unknown) {
  const src = text(value);
  return src.startsWith("/") && !src.startsWith("//") && !/[\\\u0000-\u001f]/.test(src) ? src : "";
}

function playersFromRoster(roster: unknown): EsportsDirectoryPlayer[] {
  if (!Array.isArray(roster)) return [];
  const players: EsportsDirectoryPlayer[] = [];
  for (const member of roster) {
    if (players.length >= playerLimit) break;
    if (!member || typeof member !== "object") continue;
    const row = member as Record<string, unknown>;
    if (row.isStaff === true) continue;
    const name = text(row.name);
    if (!name) continue;
    players.push({ name, role: text(row.role) || "Player", isIgl: row.isIgl === true });
  }
  return players;
}

type RawDocument = {
  event?: { id?: unknown; name?: unknown; game?: unknown; archive?: { teams?: unknown }; checkpoint?: { teams?: unknown } } | null;
};

/** Teams from one studio document. Older drafts may only carry checkpoint teams (`team` instead of `name`). */
function teamsFromDocument(document: StudioDocument | RawDocument | null | undefined, fallbackEventId = ""): EsportsDirectoryTeam[] {
  const event = (document as RawDocument | null | undefined)?.event;
  if (!event || typeof event !== "object") return [];
  const eventId = text(event.id) || fallbackEventId;
  const eventName = text(event.name) || eventId;
  const game = text(event.game);
  const archiveTeams = Array.isArray(event.archive?.teams) ? (event.archive.teams as Record<string, unknown>[]) : [];
  const checkpointTeams = Array.isArray(event.checkpoint?.teams) ? (event.checkpoint.teams as Record<string, unknown>[]) : [];
  const teams = archiveTeams.length ? archiveTeams : checkpointTeams;
  const rows: EsportsDirectoryTeam[] = [];
  for (const team of teams) {
    if (!team || typeof team !== "object") continue;
    const id = text(team.id);
    const name = text(team.name) || text(team.team);
    if (!id || !name) continue;
    rows.push({
      id,
      name,
      code: text(team.code),
      game,
      eventId,
      eventName,
      logoSrc: siteAsset(team.logoSrc),
      logoBackground: text(team.logoBackground),
      players: playersFromRoster(team.roster),
    });
  }
  return rows;
}

/** Published documents first, then the account's current studio records; deduped by team id. */
const loadEsportsTeamDirectory = cache(async (actor?: string): Promise<EsportsTeamDirectoryState> => {
  const teams: EsportsDirectoryTeam[] = [];
  const seen = new Set<string>();
  const append = (rows: EsportsDirectoryTeam[]) => {
    for (const team of rows) {
      if (seen.has(team.id)) continue;
      seen.add(team.id);
      teams.push(team);
    }
  };
  let repository: ReturnType<typeof studioRepository> = null;
  try {
    repository = studioRepository();
  } catch {
    repository = null;
  }
  if (!repository) return { teams: [], available: false };
  let available = false;
  try {
    const published = await publishedStudioRecords();
    append(published.flatMap(record => teamsFromDocument(record.document, record.id)));
    available = true;
  } catch {
    // Published data is optional; a signed-in studio member may still load current records below.
  }
  let viewer = actor;
  if (viewer === undefined) {
    try {
      viewer = (await studioActor()) ?? undefined;
    } catch {
      viewer = undefined;
    }
  }
  if (viewer) {
    try {
      const access = await repository.read(viewer);
      available = true;
      for (const record of access.records ?? []) append(teamsFromDocument(record?.draft as StudioDocument | undefined, text(record?.id)));
    } catch {
      // Accounts without studio access (for example article editors) only receive published teams.
    }
  }
  return { teams, available };
});

/** Never throws for a missing database or unconfigured environment; returns `[]` instead. */
export async function esportsTeamDirectory(actor?: string): Promise<EsportsDirectoryTeam[]> {
  return (await loadEsportsTeamDirectory(actor)).teams;
}

/** Same data plus whether the esports store could be read, so the API can show a friendly state. */
export async function esportsTeamDirectoryState(actor?: string): Promise<EsportsTeamDirectoryState> {
  return loadEsportsTeamDirectory(actor);
}

/* ------------------------------------------------------------------ *
 * Logo assets                                                        *
 * Team logos are stored either as studio media or as artwork paths.   *
 * The article save pipeline copies the resolved bytes into durable    *
 * article media; this reader never fetches an arbitrary URL.          *
 * ------------------------------------------------------------------ */

function extensionOf(file: string): EsportsLogoExtension | null {
  const match = /\.([a-z0-9]{2,5})$/i.exec(file);
  return match ? imageExtensions[match[1].toLowerCase()] ?? null : null;
}

async function readStoredMedia(name: string): Promise<EsportsLogoAsset | null> {
  if (!esportsMediaName.test(name)) return null;
  const extension = extensionOf(name);
  if (!extension) return null;
  try {
    const bytes = await readEsportsImage(name);
    return bytes?.length ? { bytes, extension } : null;
  } catch {
    return null;
  }
}

/** Repo-relative artwork files first consult the media migration map, then the local asset tree. */
async function readLocalArtworkFile(relativeFile: string): Promise<EsportsLogoAsset | null> {
  const key = relativeFile.replaceAll("\\", "/");
  const stored = migratedLocalFiles[key];
  if (stored) {
    const media = await readStoredMedia(stored);
    if (media) return media;
  }
  try {
    const bytes = await readFile(path.join(process.cwd(), key));
    const extension = extensionOf(key);
    return extension && bytes.length ? { bytes, extension } : null;
  } catch {
    return null;
  }
}

async function readArtworkAsset(asset: string, search: string): Promise<EsportsLogoAsset | null> {
  const migratedKey = Object.hasOwn(migratedArtworkFiles, asset + search)
    ? asset + search
    : Object.hasOwn(migratedArtworkFiles, asset)
      ? asset
      : "";
  if (migratedKey) {
    const media = await readStoredMedia(migratedArtworkFiles[migratedKey]);
    if (media) return media;
  }
  const team = teamLogos.find(item => `team-${item.id}` === asset);
  if (team) return readLocalArtworkFile(`assets/content/team-logos/${team.id}.webp`);
  const eventTeam = /^event-team-([a-z0-9]+)$/.exec(asset);
  if (eventTeam) return readLocalArtworkFile(`assets/esports/event-records/bmsd-2026/team-logos/${eventTeam[1]}.webp`);
  for (const map of artworkMaps) {
    if (!Object.hasOwn(map, asset)) continue;
    const file = map[asset];
    if (typeof file === "string" && file) return readLocalArtworkFile(file);
  }
  return null;
}

/**
 * Read a team logo from a site path. Supports studio uploads
 * (`/dev/esports-studio-media/<sha256>.<ext>`) and artwork paths
 * (`/dev/esports-artwork/team-<id>`, `event-team-<id>` or a themed artwork asset).
 * Returns `null` for anything else and never performs a network request.
 */
export async function readEsportsLogoAsset(src: string): Promise<EsportsLogoAsset | null> {
  try {
    if (typeof src !== "string") return null;
    const value = src.trim();
    if (!value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f]/.test(value)) return null;
    let url: URL;
    try {
      url = new URL(value, "http://site.invalid");
    } catch {
      return null;
    }
    if (url.protocol !== "http:" || url.host !== "site.invalid") return null;
    const pathname = url.pathname;
    if (pathname.startsWith(studioMediaPrefix)) {
      const name = pathname.slice(studioMediaPrefix.length);
      if (!name || name.includes("/")) return null;
      return readStoredMedia(decodeURIComponent(name));
    }
    if (pathname.startsWith(artworkPrefix)) {
      const encoded = pathname.slice(artworkPrefix.length);
      if (!encoded || encoded.includes("/")) return null;
      const asset = decodeURIComponent(encoded);
      if (!/^[a-z0-9][a-z0-9._-]{0,199}$/i.test(asset)) return null;
      return readArtworkAsset(asset, url.search);
    }
    return null;
  } catch {
    return null;
  }
}
