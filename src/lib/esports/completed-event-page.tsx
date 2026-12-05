import "server-only";
import { notFound } from "next/navigation";
import { EsportsWorkspace } from "@/components/esports/esports-workspace";
import { CompetitionRecordView } from "@/components/esports/competition-record";
import { serializeSchema } from "@/lib/seo";
import { esportsPageData } from "./page-data";
import { esportsHref, normalizeEventTab, queryValue, type EsportsQuery } from "./section-navigation";
import { completedEventDescription, esportsEventJsonLd } from "./seo";
import type { GameId } from "./types";
import { publicStudioEvent } from "./studio-server";
import { projectStudioEvent } from "./studio-model";
import { eventSections } from "./event-sections";
import { esportsViewerLocation } from "./viewer-location";
import { projectCompetitionForTab } from "./competition-tab-projection";

export async function completedEventRecord(slug: string, game?: GameId) {
  if (process.env.NODE_ENV !== "development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true") notFound();
  const { published, catalog } = await publicStudioEvent(slug);
  const event = published ? (published.published.status === "completed"
    ? projectStudioEvent(published.published, new Date(published.publishedAt).toISOString()) : undefined)
    : catalog && !catalog.scheduled ? catalog : undefined;
  if (!event || (game && event.game !== game)) notFound();
  return (await import("./newsroom-server")).withEventNews(event);
}

export async function completedEventPage(slug: string, tab?: string, game?: GameId, query: EsportsQuery = {}) {
  const event = await completedEventRecord(slug,game);
  const activeTab = normalizeEventTab(tab);
  const jsonLd = esportsEventJsonLd({
    game: event.game,
    path: esportsHref(event.game, `events/${event.slug}`),
    name: event.name,
    description: completedEventDescription(event),
    startsOn: event.startsOn,
    endsOn: event.endsOn,
    status: "completed",
    organizer: (event.archive?.organizers ?? event.organizers ?? [])[0] ?? null,
    venue: event.checkpoint?.venue ?? null,
    image: event.bannerSrc || event.cardBannerSrc || null,
  });
  const schema = <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }} />;
  const legacyFinal = event.archive?.stages.find(stage => stage.id.endsWith("grand-finals"));
  const sharedProgression = activeTab === "progression" && event.archive?.stages.length &&
    (!event.archive.finalsRoutes?.length || legacyFinal);
  if (event.archive && (activeTab === "matches" || sharedProgression)) {
    const { competitionFromPublicCatalog } = await import("./studio-competition-archive");
    const checkedAt = event.lastImportedAt ?? `${event.endsOn}T00:00:00Z`;
    const catalog = competitionFromPublicCatalog(event, checkedAt);
    if (sharedProgression && legacyFinal && event.archive.finalsRoutes?.length) {
      for (const stage of catalog.stages) {
        const routes = event.archive.finalsRoutes.filter(route => route.stageId === stage.id);
        if (!routes.length || stage.advancement?.some(route => route.targetStageId === legacyFinal.id)) continue;
        stage.advancement = [...(stage.advancement ?? []), ...routes.map(route => ({
          targetStageId: legacyFinal.id, label: route.description || route.title, places: route.places, teamIds: route.teamIds,
        }))];
      }
    }
    const competition = projectCompetitionForTab(catalog, activeTab);
    return <>{schema}<CompetitionRecordView event={competition} checkedAt={checkedAt} activeTab={activeTab} sharedLayout
      sections={eventSections.map(([section]) => section)} initialMatchId={queryValue(query.match)} viewerLocation={esportsViewerLocation(query)}/></>;
  }
  const page = await esportsPageData({ designPreview: true,game:event.game,view:"event" });
  return <>{schema}<EsportsWorkspace view="event" {...page} initialGame={event.game} completedEvent={event} eventTab={activeTab} /></>;
}
