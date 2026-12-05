import "server-only";
import { publishedCompetition } from "./automation-server";
import { esportsHref, isEsportsEventAlias } from "./section-navigation";
import { stagedEvent } from "./staged-event-server";
import type { GameId } from "./types";

export async function publicCompetitionReport(id: string, game: GameId) {
  if (isEsportsEventAlias(game,id)) return;
  const record = await publishedCompetition(id,game);
  if (record) return record.published.supersededBy ? undefined : record.published;
  const staged = await stagedEvent(esportsHref(game,"events/" + id),false);
  if (staged) return staged.kind === "publication" ? staged.competition.published : undefined;

  const { publicStudioEvent } = await import("./studio-server");
  const { competitionFromStudioArchive, competitionFromPublicCatalog } = await import("./studio-competition-archive");
  const { published, catalog } = await publicStudioEvent(id);
  if (published?.published.event.game === game && published.published.event.archive) {
    return competitionFromStudioArchive(published.published,new Date(published.publishedAt).toISOString());
  }
  if (catalog?.game === game && catalog.archive) {
    return competitionFromPublicCatalog(catalog,catalog.lastImportedAt ?? catalog.endsOn + "T00:00:00Z");
  }
}
