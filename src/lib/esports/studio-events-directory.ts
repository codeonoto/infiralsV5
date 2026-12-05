import type { Competition, CompetitionSummary } from "./competition";
import { esportsEventAliases } from "./section-navigation";
import type { StudioDocument, StudioRecord } from "./studio-model";
import { esportsGames, type CompletedEsportsEvent, type GameId } from "./types";

export type StudioEventEntry = {
  id: string;
  game: GameId;
  name: string;
  status: Competition["status"];
  startsOn: string | null;
  endsOn: string | null;
  organizers: string[];
  version: "Catalog entry" | "Draft" | "Draft changes" | "Published";
  updatedAt?: string;
  createdAt?: string;
  image?: { src: string; contain: boolean; position?: string; credit?: string };
  competition?: true;
};

export type StudioDirectoryDocument = { status: StudioDocument["status"]; event: Pick<CompletedEsportsEvent,
  "id" | "game" | "name" | "startsOn" | "endsOn" | "cardBannerSrc" | "bannerSrc" | "bannerKind" | "bannerPosition" | "bannerCredit" | "logoSrc" | "organizers"> &
  { archive?: Pick<NonNullable<CompletedEsportsEvent["archive"]>, "organizers"> } };
type StudioDirectoryVersion = Pick<StudioRecord, "id" | "updatedAt"> & { published: unknown; history: { action: string }[]; createdAt?: string };

export const studioEventPhases = [
  { id: "ongoing", title: "Ongoing" }, { id: "upcoming", title: "Upcoming" }, { id: "completed", title: "Completed" },
  { id: "cancelled", title: "Cancelled" }, { id: "unverified", title: "Unverified" },
] as const;
export const studioEventGameLabels = new Map(esportsGames.map(game => [game.id, game.label]));
export type StudioEventPage = { entries: StudioEventEntry[]; total: number; page: number; pageCount: number; available: number; partial?: boolean };

export function studioEventPage(entries: StudioEventEntry[], { game, query = "", status = "all", page = 1 }:
  { game?: GameId | null; query?: string; status?: string; page?: number } = {}): StudioEventPage {
  const scoped = entries.filter(event => !game || event.game === game);
  const search = query.trim().toLowerCase();
  const results = scoped.filter(event => (status === "all" || event.status === status) &&
    [event.name, studioEventGameLabels.get(event.game), ...event.organizers].some(value => value?.toLowerCase().includes(search)))
    .sort((left, right) => (
      studioEventPhases.findIndex(phase => phase.id === left.status) - studioEventPhases.findIndex(phase => phase.id === right.status) ||
      (left.status === "upcoming" ? (left.startsOn ?? "9999").localeCompare(right.startsOn ?? "9999") : (right.startsOn ?? "").localeCompare(left.startsOn ?? "")) ||
      left.name.localeCompare(right.name) || left.id.localeCompare(right.id)));
  const limit = 12;
  const pageCount = Math.max(1, Math.ceil(results.length / limit));
  const current = Math.min(Math.max(1, page), pageCount);
  return { entries: results.slice((current - 1) * limit, current * limit), total: results.length, page: current, pageCount, available: scoped.length };
}

export function studioEventDirectory(documents: StudioDirectoryDocument[], records: StudioDirectoryVersion[], summaries: CompetitionSummary[]) {
  const saved = new Map(records.map(record => [record.id, record]));
  const entries = new Map<string, StudioEventEntry>();
  for (const { event, status } of documents) {
    const record = saved.get(event.id);
    const banner = event.cardBannerSrc || event.bannerSrc;
    const src = banner || event.logoSrc;
    entries.set(event.id, {
      id: event.id, game: event.game, name: event.name, status, startsOn: event.startsOn, endsOn: event.endsOn,
      organizers: event.organizers ?? event.archive?.organizers ?? [],
      version: !record ? "Catalog entry" : !record.published ? "Draft" : record.history[0]?.action === "save" ? "Draft changes" : "Published",
      updatedAt: record?.updatedAt,
      createdAt: record?.createdAt,
      image: src ? { src, contain: !banner || event.bannerKind === "logo", position: event.bannerPosition, credit: banner ? event.bannerCredit : undefined } : undefined,
    });
  }
  const aliases = new Map<string, StudioEventEntry>();
  const legacyLinks = new Map<string, CompetitionSummary[]>();
  const competitionIds = new Set(summaries.map(summary => summary.id));
  for (const summary of summaries) {
    if (!summary.legacyId || competitionIds.has(summary.legacyId)) continue;
    const existing = entries.get(summary.legacyId);
    if (existing?.game !== summary.game) continue;
    legacyLinks.set(summary.legacyId, [...(legacyLinks.get(summary.legacyId) ?? []), summary]);
  }
  for (const summary of summaries) {
    const original = entries.get(summary.id);
    const src = summary.bannerSrc || summary.logoSrc;
    entries.set(summary.id, {
      id: summary.id, game: summary.game, name: summary.name, status: summary.status,
      startsOn: summary.startsOn, endsOn: summary.endsOn,
      organizers: summary.organizer ? [summary.organizer] : original?.organizers ?? [],
      version: summary.published ? "Published" : "Draft",
      updatedAt: summary.updatedAt?.toISOString() ?? summary.checkedAt,
      createdAt: summary.createdAt?.toISOString(),
      image: src ? { src, contain: !summary.bannerSrc, credit: summary.bannerCredit ?? undefined } : original?.image,
      competition: true,
    });
  }
  for (const [id, related] of legacyLinks) {
    if (related.length !== 1) continue;
    const target = entries.get(related[0].id);
    if (target?.competition) {
      if (!target.image) target.image = entries.get(id)?.image;
      entries.delete(id);
      aliases.set(id, target);
    }
  }
  for (const { game, source, destination } of esportsEventAliases) {
    const target = entries.get(destination) ?? aliases.get(destination);
    const oldEntry = entries.get(source);
    if ((target && target.game !== game) || (oldEntry && oldEntry.game !== game)) continue;
    if (oldEntry && (!target || (oldEntry.competition && !target.competition))) {
      if (!oldEntry.image) oldEntry.image = target?.image;
      entries.delete(destination);
      aliases.set(destination, oldEntry);
      continue;
    }
    if (!target) continue;
    entries.delete(source);
    aliases.set(source, target);
  }
  return { entries: [...entries.values()], find: (id: string) => entries.get(id) ?? aliases.get(id) };
}

export function studioEventOverview(entries: StudioEventEntry[]) {
  const counts = { total: entries.length, upcoming: 0, ongoing: 0, completed: 0, published: 0 };
  const recent: (StudioEventEntry & { updatedAt: string })[] = [];
  const created: string[] = [];
  for (const entry of entries) {
    if (entry.status === "upcoming" || entry.status === "ongoing" || entry.status === "completed") counts[entry.status]++;
    // Catalog entries come from public catalog data and have no Studio revision.
    if (entry.version !== "Draft") counts.published++;
    if (entry.updatedAt) recent.push({ ...entry, updatedAt: entry.updatedAt });
    if (entry.createdAt) created.push(entry.createdAt);
  }
  recent.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.id.localeCompare(b.id));
  return { counts, recent: recent.slice(0, 4).map(({ id, game, name, status, updatedAt }) => ({ id, game, name, status, updatedAt })), created };
}
