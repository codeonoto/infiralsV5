import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/metadata";
import { competitionRecordWithMedia } from "@/lib/esports/automation-server";
import { eventDetailSection } from "@/lib/esports/live-status";
import { esportsHref } from "@/lib/esports/section-navigation";
import { competitionDescription, competitionIndexable, competitionSearchTitle, completedEventDescription, gameLabelFor, scheduledEventDescription } from "@/lib/esports/seo";
import { stagedEvent } from "@/lib/esports/staged-event-server";
import { projectStudioEvent, studioScheduled } from "@/lib/esports/studio-model";
import { publicStudioEvent } from "@/lib/esports/studio-server";
import type { Competition } from "@/lib/esports/competition";
import type { CompletedEsportsEvent, GameId } from "@/lib/esports/types";

type EventShare = {
  game: GameId;
  name: string;
  searchTitle?: string;
  description: string;
  path: string;
  index: boolean;
  artwork: Array<string | undefined>;
  logo?: string;
  revision?: string;
};

export const studioEvent = cache(async (id: string, game: GameId) => {
  const record = await publicStudioEvent(id);
  if (record.deleted) notFound();
  const document = record.published?.published;
  if (document?.event.game === game && record.published) {
    const at = new Date(record.published.publishedAt).toISOString();
    return {
      completed: document.status === "completed",
      event: projectStudioEvent(document, at),
      scheduled: document.status === "completed" ? undefined : studioScheduled(document, at),
      revision: at,
    };
  }
  const event = record.catalog?.game === game ? record.catalog : undefined;
  return { completed: false, event, scheduled: event?.scheduled, revision: event?.lastImportedAt };
});

function competitionShare(event: Competition, path: string, revision: string): EventShare {
  return {
    game: event.game, name: event.name, path, revision,
    searchTitle: competitionSearchTitle(event),
    description: competitionDescription(event),
    index: competitionIndexable(event),
    artwork: [event.media?.bannerCardSrc, event.media?.bannerSrc],
    logo: event.media?.logoVariants?.light ?? event.media?.logoSrc,
  };
}

function archiveShare(event: CompletedEsportsEvent, game: GameId, revision?: string): EventShare {
  return {
    game, name: event.name, revision, index: true,
    path: esportsHref(game, "events/" + (event.slug || event.id)),
    description: completedEventDescription(event, game),
    artwork: [event.cardBannerSrc, event.bannerSrc], logo: event.logoVariants?.light ?? event.logoSrc,
  };
}

export async function publicEsportsEventShare(game: GameId, slug: string, section?: string): Promise<EventShare | "redirect" | null> {
  const staged = await stagedEvent(esportsHref(game, section ?? "events/" + slug), false);
  if (staged?.kind === "hidden") return null;
  if (staged?.kind === "redirect") {
    if (section) return "redirect";
    const canonical = await stagedEvent(staged.path, false);
    if (canonical?.kind !== "publication") return null;
    return competitionShare(canonical.competition.published, canonical.path, canonical.competition.publishedAt);
  }

  const competition = staged?.competition ?? await competitionRecordWithMedia(slug, game);
  if (competition) return competitionShare(competition.published,
    staged?.path ?? esportsHref(game, "events/" + competition.id), competition.publishedAt);

  if (process.env.NODE_ENV === "production" && process.env.ESPORTS_STUDIO_ENABLED !== "true") return null;
  const { completed, event, scheduled, revision } = await studioEvent(slug, game);
  if (completed && event) return archiveShare(event, game, revision);
  if (section?.startsWith("ongoing/") && scheduled?.status !== "Ongoing") return null;
  if (scheduled) return {
    game, name: scheduled.name, revision, index: true,
    path: esportsHref(game, eventDetailSection(scheduled)),
    description: scheduledEventDescription(scheduled, game),
    artwork: [event?.cardBannerSrc, scheduled.bannerSrc], logo: scheduled.logoVariants?.light ?? scheduled.logoSrc,
  };
  return event ? archiveShare(event, game, revision) : null;
}

export function esportsEventMetadata(share: EventShare) {
  const [, , game, , event] = share.path.split("/");
  const revision = Date.parse(share.revision ?? "");
  const url = "/share/esports/" + game + "/" + encodeURIComponent(event)
    + (Number.isFinite(revision) ? "?v=" + revision.toString(36) : "");
  return {
    ...pageMetadata(share.searchTitle ?? share.name, share.description, share.path, {
      url, width: 1200, height: 630, alt: share.name + " · " + gameLabelFor(share.game),
    }),
    robots: { index: share.index, follow: true },
  };
}
