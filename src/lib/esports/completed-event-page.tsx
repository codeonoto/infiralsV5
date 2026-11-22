import "server-only";
import { notFound } from "next/navigation";
import { EsportsWorkspace } from "@/components/esports/esports-workspace";
import { serializeSchema } from "@/lib/seo";
import { esportsPageData } from "./page-data";
import { esportsHref, normalizeEventTab } from "./section-navigation";
import { completedEventDescription, esportsEventJsonLd } from "./seo";
import type { GameId } from "./types";
import { publicStudioEvent } from "./studio-server";
import { projectStudioEvent } from "./studio-model";

export async function completedEventRecord(slug: string, game?: GameId) {
  if (process.env.NODE_ENV !== "development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true") notFound();
  const { published, catalog } = await publicStudioEvent(slug);
  const event = published ? (published.published.status === "completed"
    ? projectStudioEvent(published.published, new Date(published.publishedAt).toISOString()) : undefined)
    : catalog && !catalog.scheduled ? catalog : undefined;
  if (!event || (game && event.game !== game)) notFound();
  return (await import("./newsroom-server")).withEventNews(event);
}

export async function completedEventPage(slug: string, tab?: string, game?: GameId) {
  const event = await completedEventRecord(slug,game);
  const page = await esportsPageData({ designPreview: true,game:event.game,view:"event" });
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
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }} /><EsportsWorkspace view="event" {...page} initialGame={event.game} completedEvent={event} eventTab={normalizeEventTab(tab)} /></>;
}
