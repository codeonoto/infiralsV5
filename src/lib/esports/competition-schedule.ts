import type { Competition } from "./competition";
import type { ScheduledEsportsEvent } from "./types";
import eventLogos from "./source-event-logos.json" with { type: "json" };
import { eventLogoSurface } from "./logo-surface";
import { eventPhotos, pubgmWinnerPhotos } from "./event-photos";
import { eventArtwork } from "./event-artwork";
import codmChampions from "./codm-champion-artwork.json" with { type: "json" };

export type CompetitionChampionArtworkData = { champion: string; source: string; logoSrc?: string; logoSource?: string };
const codmChampionArtwork: Record<string, CompetitionChampionArtworkData> = codmChampions;

const winnerName = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "")
  .toLowerCase().trim().replace(/\s+\[[a-z0-9]+\]$/, "").replace(/^team\s+|\s+esports$/g, "").replace(/[^a-z0-9]/g, "");

export function competitionSchedule(event: Competition): ScheduledEsportsEvent & { championArtwork?: CompetitionChampionArtworkData } {
  const logoSrc = event.media?.logoSrc ?? (eventLogos as Record<string,string>)[event.id];
  const bannerSrc = event.media?.bannerSrc;
  const status = event.lifecycle?.phase ?? event.status;
  const candidate = status === "completed" ? eventPhotos[event.id] ?? pubgmWinnerPhotos[event.id] : undefined;
  const champions = (event.awards ?? []).filter(award => /^champion$|^tournament winner$/i.test(award.title.trim()));
  const replaceUncredited = bannerSrc && candidate?.replaces === bannerSrc && !event.media?.bannerCredit;
  const photo = candidate && (!bannerSrc || candidate.src === bannerSrc || replaceUncredited) &&
    champions.every(award => winnerName(award.recipient) === winnerName(candidate.winner)) ? candidate : undefined;
  const codmResult = event.game === "codm" && status === "completed" && event.startsOn?.startsWith("2026-")
    ? codmChampionArtwork[event.id] : undefined;
  const championArtwork = !bannerSrc && !photo && codmResult &&
    champions.every(award => winnerName(award.recipient) === winnerName(codmResult.champion)) ? codmResult : undefined;
  const fallback = photo ?? (!bannerSrc && status !== "completed" ? eventArtwork[event.id] : undefined);
  const date = (value: string) => new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
  return {
    id: event.id, game: event.game, name: event.name,
    status: status === "ongoing" ? "Ongoing" : "Upcoming",
    startsOn: event.startsOn ?? undefined,
    endsOn: event.endsOn ?? undefined,
    dates: event.startsOn ? date(event.startsOn) + (event.endsOn && event.endsOn !== event.startsOn ? ` – ${date(event.endsOn)}` : !event.endsOn ? " · End date unconfirmed" : "") : "Dates to be confirmed",
    venue: event.venue ?? "To be confirmed",
    prizePool: event.prizePool ?? "To be confirmed",
    teamCount: event.teams?.length || undefined,
    organizers: event.organizer ? [event.organizer] : [],
    bannerSrc: photo?.src ?? bannerSrc ?? fallback?.src,
    bannerCredit: event.media?.bannerCredit ?? fallback?.credit,
    bannerSource: fallback?.source,
    bannerIsWinner: !!photo,
    championArtwork,
    bannerFit: photo?.fit ?? (!bannerSrc ? eventArtwork[event.id]?.fit : undefined),
    bannerBackground: fallback?.fit === "contain" ? "#141414" : undefined,
    logoSrc,
    logoVariants: event.media?.logoVariants,
    logoBackground: eventLogoSurface(logoSrc),
    bannerKind: bannerSrc || fallback || event.game === "cs2" && !!(eventLogos as Record<string,string>)[event.id] ? "photo" : undefined,
    sources: event.sources.map(({ label, url }) => ({ label, url })),
  };
}
