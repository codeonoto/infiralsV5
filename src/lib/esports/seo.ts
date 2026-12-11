import { siteUrl, shareImage } from "@/lib/metadata";
import { absoluteSiteUrl, breadcrumbSchema, clampSeoDescription, clampSeoTitle } from "@/lib/seo";
import { esportsHref } from "./section-navigation";
import { esportsGames, type CompletedEsportsEvent, type EsportsView, type GameId, type ScheduledEsportsEvent } from "./types";
import type { Competition } from "./competition";
import { competitionCardPodium } from "./event-podium";

export { clampSeoDescription as clampDescription, clampSeoTitle };

const monthDayYear = (iso?: string | null) => {
  if (!iso) return "";
  const time = Date.parse(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (!Number.isFinite(time)) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(time));
};

export function gameLabelFor(game?: GameId | null): string {
  if (!game) return "Esports";
  return esportsGames.find(item => item.id === game)?.label ?? String(game).toUpperCase();
}

export function esportsSectionDescription(game: GameId, view: EsportsView): string {
  const label = gameLabelFor(game);
  switch (view) {
    case "live":
      return clampSeoDescription(`Follow ${label} esports tournaments on INFIRALS with recent winners, upcoming schedules, event listings and standings.`);
    case "ongoing":
      return clampSeoDescription(`Track ongoing and upcoming ${label} esports tournaments with dates, participating teams, schedules and updates on INFIRALS.`);
    case "past":
      return clampSeoDescription(`Browse completed ${label} esports events with final standings, winners, prize pools, dates and match archives on INFIRALS.`);
    case "rankings":
      return clampSeoDescription(`Check published ${label} esports team and player rankings on INFIRALS with points, standings updates and official sources.`);
    case "news":
      return clampSeoDescription(`Read ${label} esports news, tournament updates and match coverage with linked official sources on INFIRALS.`);
    case "calendar":
      return clampSeoDescription(`Find upcoming ${label} esports matches, published tournament dates and match times on INFIRALS.`);
    case "lineups":
      return clampSeoDescription(`INFIRALS ${label} esports team lineups and roster coverage. Planned section, coming soon.`);
    default:
      return clampSeoDescription(`Follow ${label} esports schedules, tournament standings and match records on INFIRALS.`);
  }
}

export function competitionIndexable(event: Competition) {
  return !event.supersededBy && (event.status !== "unverified" ||
    Boolean(event.startsOn && event.sources?.some(source => source.url)));
}

function hasPublishedStandings(event: Competition) {
  return event.standings?.some(board => !board.scorecardsOnly && board.rows.length > 0);
}

export function competitionSearchTitle(event: Competition) {
  if ((event.lifecycle?.phase ?? event.status) !== "completed") return event.name;
  const standings = hasPublishedStandings(event);
  if (!standings && !competitionCardPodium(event).length) return event.name;
  const title = event.name + (event.game === "bgmi" && standings ? " Results & Points Table" : " Results");
  return title.length <= 49 ? title : event.name;
}

export function competitionDescription(event: Competition, fallbackGame?: GameId): string {
  const label = gameLabelFor(event.game ?? fallbackGame);
  const phase = event.lifecycle?.phase ?? event.status;
  const start = monthDayYear(event.startsOn);
  const end = monthDayYear(event.endsOn);
  const datePart = start && end && start !== end ? `${start} to ${end}` : start || end;
  const maxLength = 156;
  const head = datePart ? `${event.name} (${label}, ${datePart})` : `${event.name} (${label})`;
  const withOrganizer = event.organizer ? `${head}, organized by ${event.organizer}.` : `${head}.`;
  const champion = competitionCardPodium(event).find(place => place.rank === 1);
  const finalPoints = champion?.points;
  const points = finalPoints === undefined ? "" : " with " + finalPoints.toLocaleString("en-IN") + " points";
  const result = champion ? event.name + " results. " + champion.name + " won" + points + "." : undefined;
  const intro = result && result.length <= maxLength ? result
    : withOrganizer.length <= maxLength ? withOrganizer : clampSeoDescription(head + ".", maxLength);
  const parts: string[] = [];
  if (result && intro === result && hasPublishedStandings(event)) parts.push("See the final standings.");
  if (champion && intro !== result) parts.push(champion.name + " won the tournament.");
  const details: string[] = [];
  if (event.teams?.length > 0) details.push(event.teams.length + (event.teams.length === 1 ? " team" : " teams"));
  if (event.prizePool && !/pending|to be confirmed|^tbd$|^—$/i.test(event.prizePool)) details.push("prize pool " + event.prizePool);
  if (details.length) parts.push(details.join(" · ") + ".");
  if (!champion) {
    const scored = event.brMatches?.some(match => match.results.length > 0)
      || event.series?.some(series => series.status === "completed")
      || event.matchStandings?.some(board => board.rows.length > 0);
    if (phase === "cancelled") parts.push("The tournament was cancelled.");
    else if (event.standings?.some(board => board.rows.length > 0)) parts.push("See the published standings.");
    else if (scored) parts.push("See the recorded match results.");
    else if (event.fixtures?.length) parts.push("See the published match schedule.");
    else if (event.overview?.trim()) parts.push(event.overview.trim());
  }
  return parts.reduce((description, sentence) => {
    const candidate = `${description} ${sentence}`;
    return candidate.length <= maxLength ? candidate : description;
  }, intro);
}

export function completedEventDescription(event: CompletedEsportsEvent, fallbackGame?: GameId): string {
  const label = gameLabelFor(event.game ?? fallbackGame);
  const dates = event.datesLabel || [monthDayYear(event.startsOn), monthDayYear(event.endsOn)].filter(Boolean).join(" to ");
  const parts: string[] = [];
  parts.push(dates ? `${event.name} (${label}, ${dates}).` : `${event.name} (${label}).`);
  const details: string[] = [];
  if (event.prizePool) details.push(`Prize pool ${event.prizePool}`);
  const teams = event.plannedCounts?.teams ?? event.archive?.teams.length ?? event.checkpoint?.teams?.length ?? 0;
  if (teams > 0) details.push(`${teams} teams`);
  if (event.checkpoint?.venue && event.checkpoint.venue !== "To be confirmed") details.push(event.checkpoint.venue);
  if (details.length) parts.push(`${details.join(", ")}.`);
  if (event.archive?.stages.some(stage => (stage.matchCount ?? 0) > 0)) parts.push("See the archived stages.");
  if (event.checkpoint?.teams.length) parts.push("See the published standings.");
  return clampSeoDescription(parts.join(" "));
}

export function scheduledEventDescription(event: ScheduledEsportsEvent, fallbackGame?: GameId): string {
  const label = gameLabelFor(event.game ?? fallbackGame);
  const statusWord = event.status === "Ongoing" ? "Ongoing" : "Upcoming";
  const parts: string[] = [`${statusWord} ${label} tournament: ${event.name}.`];
  const details: string[] = [];
  if (event.dates) details.push(event.dates);
  if (event.prizePool) details.push(`Prize pool ${event.prizePool}`);
  if (event.venue && event.venue !== "To be confirmed") details.push(event.venue);
  if (details.length) parts.push(`${details.join(", ")}.`);
  return clampSeoDescription(parts.join(" "));
}

export function esportsEventJsonLd(input: {
  game: GameId;
  path: string;
  name: string;
  description: string;
  startsOn?: string | null;
  endsOn?: string | null;
  status: string;
  organizer?: string | null;
  venue?: string | null;
  image?: string | null;
}) {
  const label = gameLabelFor(input.game);
  const url = absoluteSiteUrl(input.path);
  const venue = input.venue?.trim();
  const hasPhysicalVenue = venue && !/\b(?:online|virtual|remote|tba|tbd|to be (?:confirmed|announced))\b/i.test(venue) && !/^(?:unknown|n\/a|not (?:announced|available)|[-–—]+)$/i.test(venue);
  const eventPage = hasPhysicalVenue && input.startsOn ? {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    "@id": `${url}#event`,
    name: input.name,
    url,
    description: input.description,
    sport: `${label} Esports`,
    inLanguage: "en-IN",
    ...(input.status === "cancelled" ? { eventStatus: "https://schema.org/EventCancelled" } :
      ["upcoming", "ongoing"].includes(input.status) ? { eventStatus: "https://schema.org/EventScheduled" } : {}),
    startDate: input.startsOn,
    ...(input.endsOn ? { endDate: input.endsOn } : {}),
    ...(input.organizer ? { organizer: { "@type": "Organization", name: input.organizer } } : {}),
    location: { "@type": "Place", name: venue },
    image: [absoluteSiteUrl(input.image || shareImage)],
    isPartOf: { "@id": `${siteUrl}/#website` },
  } : {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    name: input.name,
    url,
    description: input.description,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
  };
  const breadcrumbs = breadcrumbSchema([
    { label: "Home", href: "/" },
    { label: "Esports", href: "/esports" },
    { label, href: esportsHref(input.game) },
    { label: "Events", href: esportsHref(input.game, "events") },
    { label: input.name, href: input.path },
  ]);
  return [eventPage, breadcrumbs];
}

export function esportsSectionJsonLd(input: {
  game: GameId;
  view: EsportsView;
  path: string;
  title: string;
  description: string;
}) {
  const label = gameLabelFor(input.game);
  const url = absoluteSiteUrl(input.path);
  const sectionLabels: Partial<Record<EsportsView, string>> = {
    ongoing: "Ongoing Events",
    past: "Past Events",
    rankings: "Rankings",
    news: "News",
    lineups: "Lineups",
    calendar: "Calendar",
  };
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Esports", href: "/esports" },
    { label, href: esportsHref(input.game) },
    ...(input.view !== "live" && sectionLabels[input.view] ? [{ label: sectionLabels[input.view]!, href: input.path }] : []),
  ];
  const page = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name: input.title,
    description: input.description,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
  };
  return [page, breadcrumbSchema(crumbs)];
}
