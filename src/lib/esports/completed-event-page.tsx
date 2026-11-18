import "server-only";
import { notFound } from "next/navigation";
import { EsportsWorkspace } from "@/components/esports/esports-workspace";
import { esportsPageData } from "./page-data";
import { normalizeEventTab } from "./section-navigation";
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
  return <EsportsWorkspace view="event" {...page} initialGame={event.game} completedEvent={event} eventTab={normalizeEventTab(tab)} />;
}
