import "server-only";
import { canManageCollection, managesAllGames, studioGameIds } from "./studio-permissions.mjs";
import { withAutomationStore } from "./automation-server";
import { localPilotRepository } from "./staged-event-server";
import { completedCatalogEvents } from "./catalog-server";
import { studioEventDirectory, type StudioDirectoryDocument } from "./studio-events-directory";
import { esportsEventAliases } from "./section-navigation";
import type { CompetitionSummary } from "./competition";
import type { StudioAccess } from "./studio-server";
import type { StudioRepository } from "./studio-repository.mjs";

type Scope = Pick<StudioAccess, "role" | "eventIds" | "gameIds" | "deletedIds">;

export async function studioCompetitionDirectory(access: Scope) {
  const allGames = managesAllGames(access.role);
  const games = allGames ? studioGameIds : access.role === "editor" ? [] : access.gameIds ?? [];
  const sharedEnabled = process.env.ESPORTS_SHARED_PUBLICATIONS_ENABLED === "true";
  const [shared, legacy] = await Promise.allSettled([
    localPilotRepository()?.editorEvents(access.role === "editor" ? studioGameIds : games, true),
    !sharedEnabled && canManageCollection({ role: access.role }) ? withAutomationStore(store => store.competitionSummaries(games)) : [],
  ]);
  const summaries = new Map<string, CompetitionSummary>();
  const removed = new Set(access.deletedIds);
  const registered = shared.status === "fulfilled" ? shared.value ?? [] : [];
  const active = registered.filter(row => !row.deletedAt);
  const activeIds = new Set(active.flatMap(row => row.legacyId ? [row.id, row.legacyId] : [row.id]));
  for (const row of registered) {
    if (row.deletedAt) {
      removed.add(row.id);
      if (row.legacyId && !activeIds.has(row.legacyId)) removed.add(row.legacyId);
    }
  }
  if (legacy.status === "fulfilled") for (const row of legacy.value as CompetitionSummary[]) {
    if (!removed.has(row.id) && (!row.legacyId || !removed.has(row.legacyId))) summaries.set(row.id, row);
  }
  for (const alias of esportsEventAliases) {
    if (removed.has(alias.destination) && !activeIds.has(alias.source)) removed.add(alias.source);
  }
  for (const row of active) {
    if (allGames || games.includes(row.game) || access.eventIds.includes(row.id)) {
      summaries.set(row.id, row);
      removed.delete(row.id);
    }
  }
  return { summaries: [...summaries.values()].filter(row => !removed.has(row.id)), removed,
    partial: shared.status === "rejected" || legacy.status === "rejected" };
}

export async function studioDirectoryPageData(access: Scope, records: (StudioDirectoryDocument & {
  id: string; updatedAt: string; createdAt?: string; published: unknown; history: { action: string }[];
})[], competition?: Awaited<ReturnType<typeof studioCompetitionDirectory>>) {
  const [{ summaries, partial, removed }, catalog] = await Promise.all([competition ?? studioCompetitionDirectory(access), completedCatalogEvents()]);
  const activeRecords = records.filter(record => !removed.has(record.id));
  const ids = new Set(activeRecords.map(record => record.id));
  const documents: StudioDirectoryDocument[] = [...activeRecords, ...catalog.flatMap(event =>
    !ids.has(event.id) && !removed.has(event.id) && (managesAllGames(access.role) || access.gameIds?.includes(event.game) || access.eventIds.includes(event.id))
      ? [{ event, status: event.status === "Ongoing" ? "ongoing" as const : "completed" as const }] : [])];
  const visibleIds = new Set([...documents.map(row => row.event.id), ...summaries.map(row => row.id)]);
  const redirects = new Set<string>(esportsEventAliases.filter(alias => visibleIds.has(alias.destination)).map(alias => alias.source));
  return { directory: studioEventDirectory(documents, activeRecords, summaries.filter(row => !redirects.has(row.id))), partial };
}

export async function studioDirectoryForActor(repository: StudioRepository, actor: string) {
  const access = await repository.directory(actor);
  return studioDirectoryPageData(access, access.rows.map((row: StudioDirectoryDocument & {
    id: string; published: boolean; action: string | null; updatedAt: Date; createdAt: Date | null;
  }) => ({ ...row, updatedAt: row.updatedAt.toISOString(), createdAt: row.createdAt?.toISOString(),
    history: row.action ? [{ action: row.action }] : [] })));
}
