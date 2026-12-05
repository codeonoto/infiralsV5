import "server-only";
import { cache } from "react";
import { competitionLifecycle } from "./automation-lifecycle.mjs";
import type { Competition, PublishedCompetition } from "./competition";
import { eventPublicationRepositoryForUrl, EventPublicationRepository } from "./event-publication-repository.mjs";
import { emptyNewsroom, projectNewsroom, type NewsroomDocument } from "./newsroom";
import { esportsGame, esportsHref, type EsportsQuery } from "./section-navigation";
import type { EventNewsEntry, GameId } from "./types";
import { localEsportsPreviewDatabase } from "./local-preview";
import { studioRepository } from "./studio-server";
import { projectArticleCoverage } from "./article-coverage";
import { competitionPublicDocument } from "./competition-public-document";

type StagedEvent =
  | { kind: "hidden" }
  | { kind: "redirect"; path: string }
  | { kind: "publication"; path: string; competition: PublishedCompetition; news: EventNewsEntry[]; hasNews: boolean };

let repository: EventPublicationRepository | undefined;

export function localPilotRepository() {
  if (process.env.NODE_ENV === "production" && process.env.ESPORTS_SHARED_PUBLICATIONS_ENABLED === "true") {
    const studio = studioRepository();
    if (!studio) throw Error("Shared Esports publications require the Studio database.");
    return repository ??= new EventPublicationRepository(studio.pool);
  }
  const url = process.env.INFIRALS_LOCAL_ESPORTS_PILOTS_READY === "true" ? localEsportsPreviewDatabase() : null;
  return url ? getRepository(url) : null;
}

export const localPilotPublications = cache(async (game?: GameId, summaries = true, feedOnly = false, includePodium = false) => {
  const repository = localPilotRepository();
  if (!repository) return { ids: new Set<string>(), records: [] as PublishedCompetition[] };
  const rows = await repository.publicationRows(game, summaries, feedOnly, includePodium);
  return {
    ids: new Set<string>(rows.map(row => row.id)),
    records: rows.flatMap(row => row.document ? [{
      ...projectPublication(row.document, row.publishedAt, row.canonicalPath ?? undefined),
      teamCount: row.teamCount ?? undefined,
    }] : []),
  };
});

function getRepository(url: string) {
  const connection = new URL(url);
  if (connection.protocol !== "postgresql:" || connection.hostname !== "127.0.0.1" || !connection.port) {
    throw Error("Esports staging requires an isolated loopback database.");
  }
  return repository ??= eventPublicationRepositoryForUrl(connection.href);
}

export const stagedEvent = cache(async (path: string, includeCoverage = true): Promise<StagedEvent | null> => {
  const url = process.env.NODE_ENV === "development" ? process.env.ESPORTS_EVENT_STAGING_DATABASE_URL : undefined;
  const repository = url ? getRepository(url) : localPilotRepository();
  if (!repository) return null;
  const row = await repository.resolvePublishedPath(path, includeCoverage);
  if (!row) return null;
  if (row.hidden) return { kind: "hidden" };
  if (row.redirectTo) return { kind: "redirect", path: row.redirectTo };
  const competition = projectPublication(row.document, row.publishedAt, row.canonicalPath);
  return {
    kind: "publication", path: row.canonicalPath,
    competition, hasNews: row.hasNews,
    news: [...projectPilotNews(row, competition.published.name), ...(includeCoverage ? await projectArticleCoverage(competition.published) : [])],
  };
});

export function projectPilotNews(row: { newsCategories: NewsroomDocument["categories"]; news: NewsroomDocument["posts"] }, eventName: string) {
  return projectNewsroom({ ...emptyNewsroom(), categories: row.newsCategories, posts: row.news })
    .map(({ entry }) => ({ ...entry, eventName }));
}

function projectPublication(document: Competition, at: Date, canonicalPath?: string): PublishedCompetition {
  const publishedAt = at.toISOString();
  const published = { ...competitionPublicDocument(document), lifecycle: { ...document.lifecycle, ...competitionLifecycle(document) } } as Competition;
  const checkedAt = document.sources.map(source => source.checkedAt).sort().at(-1) ?? publishedAt;
  return { id: document.id, game: document.game, published, publishedAt, checkedAt, canonicalPath };
}

export function stagedEventHref(path: string, query: EsportsQuery) {
  const [, , slug, ...segments] = path.split("/");
  const game = esportsGame(slug);
  if (!game) throw Error("Invalid staged event canonical path.");
  return esportsHref(game, segments.join("/"), query);
}
