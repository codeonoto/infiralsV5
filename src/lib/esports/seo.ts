import { siteUrl, shareImage } from "@/lib/metadata";
import { absoluteSiteUrl, breadcrumbSchema, clampSeoDescription, clampSeoTitle } from "@/lib/seo";
import { esportsHref } from "./section-navigation";
import { esportsGames, type CompletedEsportsEvent, type EsportsView, type GameId, type ScheduledEsportsEvent } from "./types";
import type { Competition } from "./competition";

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

export function competitionDescription(event: Competition, fallbackGame?: GameId): string {
  const label = gameLabelFor(event.game ?? fallbackGame);
  const phase = event.lifecycle?.phase ?? event.status;
  const start = monthDayYear(event.startsOn);
  const end = monthDayYear(event.endsOn);
  const datePart = start && end && start !== end ? `${start} to ${end}` : start || end;
  const parts: string[] = [];
  const head = datePart ? `${event.name} (${label}, ${datePart})` : `${event.name} (${label})`;
  parts.push(event.organizer ? `${head}, organized by ${event.organizer}.` : `${head}.`);
  const details: string[] = [];
  if (event.prizePool) details.push(`Prize pool ${event.prizePool}`);
  if (event.teams?.length > 0) details.push(`${event.teams.length} teams`);
  if (event.stages?.length > 0) details.push(`${event.stages.length} stages`);
  const scorecards = event.recordedScorecardCount ?? ((event.series?.length ?? 0) + (event.brMatches?.length ?? 0) + (event.matchStandings?.length ?? 0));
  if (scorecards > 0) details.push(`${scorecards} recorded matches`);
  if (details.length) parts.push(`${details.join(", ")}.`);
  const tail = phase === "completed" || phase === "schedule-ended"
    ? "Check final standings, results and sources on INFIRALS."
    : phase === "ongoing"
      ? "Follow live standings, match results and schedules on INFIRALS."
      : "View tournament dates, teams and schedule updates on INFIRALS.";
  parts.push(tail);
  return clampSeoDescription(parts.join(" "));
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
  parts.push("View standings, match scorecards, winners and qualification paths on INFIRALS.");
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
  parts.push("Follow schedules, participating teams and results on INFIRALS.");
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
  const sportEvent = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    "@id": `${url}#event`,
    name: input.name,
    url,
    description: input.description,
    sport: `${label} Esports`,
    inLanguage: "en-IN",
    eventStatus: input.status === "cancelled" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    ...(input.startsOn ? { startDate: input.startsOn } : {}),
    ...(input.endsOn ? { endDate: input.endsOn } : {}),
    ...(input.organizer ? { organizer: { "@type": "Organization", name: input.organizer } } : {}),
    location: input.venue && input.venue !== "To be confirmed"
      ? { "@type": "Place", name: input.venue }
      : { "@type": "VirtualLocation", url },
    image: [absoluteSiteUrl(input.image || shareImage)],
    isPartOf: { "@id": `${siteUrl}/#website` },
  };
  const breadcrumbs = breadcrumbSchema([
    { label: "Home", href: "/" },
    { label: "Esports", href: "/esports" },
    { label, href: esportsHref(input.game) },
    { label: "Events", href: esportsHref(input.game, "events") },
    { label: input.name, href: input.path },
  ]);
  return [sportEvent, breadcrumbs];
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
