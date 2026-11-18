import "server-only";
import { competitionSchedule, type CompetitionChampionArtworkData } from "./competition-schedule";
import { esportsIsoDay, formatEsportsDate } from "./date-time";
import { eventPodiumRows } from "./event-podium";
import { ffmaxWinnerPhotos, pubgmWinnerPhotos } from "./event-photos";
import { eventDetailSection } from "./live-status";
import { esportsHref } from "./section-navigation";
import type { GameId, PreviewData } from "./types";

export type EventStatus = "Ongoing" | "Upcoming" | "Completed";
export type FrontPageEvent = {
  game: GameId;
  title: string;
  href: string;
  status: EventStatus;
  dates: string;
  image?: string;
  championArtwork?: CompetitionChampionArtworkData;
  credit?: string;
  contain?: boolean;
  position?: string;
};

const eventDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatEsportsDate(new Date(value + "T00:00:00Z")) : "";

function scheduleDates(label: string): string[] {
  return (label.match(/\b\d{2}-\d{2}-\d{4}\b/g) ?? []).map(date => date.split("-").reverse().join("-"));
}

export function frontPageEvents(data: PreviewData) {
  const today = esportsIsoDay(new Date());
  const events = new Map<string, FrontPageEvent & { order: string }>();
  const key = (game: GameId, id: string) => `${game}:${id}`;

  for (const event of data.completedEvents ?? []) {
    if (event.status === "Ongoing") continue;
    const knownPhoto = (event.game === "pubgm" ? pubgmWinnerPhotos : event.game === "ffmax" ? ffmaxWinnerPhotos : {})[event.id];
    const correctWinner = knownPhoto && eventPodiumRows(event)[0]?.team.team.trim().toLowerCase() === knownPhoto.winner;
    const source = knownPhoto ? (correctWinner ? knownPhoto.src : undefined) : event.cardBannerSrc || event.bannerSrc;
    events.set(key(event.game, event.id), {
      game: event.game,
      title: event.name,
      href: esportsHref(event.game, `events/${event.slug}`),
      status: "Completed",
      dates: event.datesLabel ?? eventDate(event.endsOn),
      order: event.endsOn,
      image: source || event.logoSrc,
      credit: source ? (correctWinner ? knownPhoto.credit : event.bannerCredit) : undefined,
      contain: !source || event.bannerKind === "logo" || (correctWinner && knownPhoto.fit === "contain"),
      position: event.bannerPosition,
    });
  }

  for (const event of data.scheduledEvents ?? []) {
    const [start, end] = scheduleDates(event.dates);
    if ((end && end < today) || (event.status === "Upcoming" && start && start < today)) continue;
    events.set(key(event.game, event.id), {
      game: event.game,
      title: event.name,
      href: esportsHref(event.game, eventDetailSection(event)),
      status: event.status,
      dates: event.dates,
      order: start ?? "",
      image: event.bannerSrc || event.logoSrc,
      credit: event.bannerSrc ? event.bannerCredit : undefined,
      contain: !event.bannerSrc || event.bannerKind === "logo" || event.bannerFit === "contain",
    });
  }

  for (const { id, game, published: event } of data.competitions ?? []) {
    const status = event.lifecycle?.phase ?? event.status;
    if (event.supersededBy) continue;
    if (status !== "ongoing" && status !== "upcoming" && status !== "completed") continue;
    if (status !== "completed" && event.endsOn && event.endsOn < today) continue;
    if (status === "upcoming" && event.startsOn && event.startsOn < today) continue;
    const card = competitionSchedule(event);
    // A mirrored record owns the public URL. Keep verified artwork from its
    // matching Studio record when the mirror has no cover of its own.
    const identity = key(game, event.legacyId ?? id);
    const original = events.get(identity);
    events.set(identity, {
      game,
      title: event.name,
      href: esportsHref(game, `events/${id}`),
      status: status === "ongoing" ? "Ongoing" : status === "upcoming" ? "Upcoming" : "Completed",
      dates: card.dates,
      order: (status === "completed" ? event.endsOn ?? event.startsOn : event.startsOn) ?? original?.order ?? "",
      image: card.bannerSrc || original?.image || card.logoSrc,
      championArtwork: card.championArtwork,
      credit: card.bannerSrc ? card.bannerCredit : original?.credit,
      contain: card.bannerSrc ? card.bannerFit === "contain" || card.bannerKind === "logo" : original?.contain ?? true,
    });
  }

  const rows = [...events.values()];
  const select = (status: EventStatus) => rows.filter(row => row.status === status)
    .sort((a, b) => status === "Upcoming"
      ? (a.order || "9999").localeCompare(b.order || "9999")
      : b.order.localeCompare(a.order));
  return { ongoing: select("Ongoing"), upcoming: select("Upcoming"), completed: select("Completed") };
}
