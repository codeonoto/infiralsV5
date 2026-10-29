import { formatEsportsDate } from "./date-time";
import { esportsGames, type FeedEvent, type GameId, type PreviewData } from "./types";
import { eventDetailSection } from "./live-status";
import { esportsHref } from "./section-navigation";

export type EsportsSearchTag = { kind:"status"|"game"|"series"|"tier"; label:string };
export type EsportsSearchEntry = { kind:"game" | "event"; label:string; detail:string; keywords:string; href:string; logoSrc:string; logoBackground:string; logoTone?:"light"|"dark"; logoVariants?:{light:string;dark:string}; winnerPhotoSrc?:string; winnerPhotoPosition?:string; winnerName?:string; tags:EsportsSearchTag[] };
function eventTags(game: GameId, status?: string, supplied: FeedEvent["listingTags"] = []): EsportsSearchTag[] {
  return [...(status ? [{kind:"status" as const,label:status}] : []),{kind:"game",label:esportsGames.find(item=>item.id===game)!.short},...supplied.filter(tag=>tag.kind!=="game")];
}
const aliases = { bgmi:"battlegrounds mobile india", pubgm:"pubg mobile", ffmax:"ffmax free-fire-max free fire max garena", codm:"call of duty mobile codm", valorant:"valorant", cs2:"counter-strike counter strike 2 csgo", pubg:"pubg battlegrounds pc" };
const eventLogos: Record<string, Pick<EsportsSearchEntry,"logoSrc"|"logoBackground"|"logoTone">> = Object.fromEntries(["bmsd-2026","bmps-2026","bgis-2026","bgms-2026"].map(slug => [slug,{logoSrc:`/dev/esports-artwork/${slug}--tournament-logo`,logoBackground:slug === "bmsd-2026" ? "#25272b" : "#f5f0e6",logoTone:slug === "bmsd-2026" ? "light" : slug === "bgms-2026" ? "dark" : undefined}]));
const gameLogo = (id: GameId) => {
  const white = id === "bgmi" || id === "pubgm" || id === "pubg" || id === "ffmax" || id === "codm";
  return {logoSrc:`/assets/esports/games/${esportsGames.find(game => game.id === id)!.logo}`,logoBackground:white ? "#17191c" : "#f5f0e6",logoTone:white ? "light" as const : undefined};
};

export function esportsSearchEntries(data: PreviewData): EsportsSearchEntry[] {
  if(data.searchEntries)return data.searchEntries;
  const gameName = (id: string) => esportsGames.find(game => game.id === id)?.label ?? id;
  const entries: EsportsSearchEntry[] = esportsGames.map(game => ({ kind:"game", label:game.label, detail:"Game", keywords:`${game.short} ${aliases[game.id]}`, href:esportsHref(game.id), ...gameLogo(game.id), tags:[] }));
  const eventIds = new Set<string>();
  for (const event of data.completedEvents ?? []) {
    eventIds.add(event.id);
    const artwork = event.logoSrc ? {logoSrc:event.logoSrc,logoVariants:event.logoVariants,logoBackground:event.logoBackground??"#f5f0e6"} : eventLogos[event.slug] ?? gameLogo(event.game);
    const championId = event.podium.find(place => place.rank === 1)?.teamId;
    const winner = event.checkpoint.teams.find(team => championId ? team.id === championId : team.rank === 1);
    const starts = new Date(`${event.startsOn}T00:00:00Z`), ends = new Date(`${event.endsOn}T00:00:00Z`);
    entries.push({ kind:"event", label:event.name, detail:`${starts.getUTCFullYear() === ends.getUTCFullYear() ? formatEsportsDate(starts) : formatEsportsDate(starts)} – ${formatEsportsDate(ends)}`, keywords:`${gameName(event.game)} ${event.slug} ${event.listingTags?.map(tag => tag.label).join(" ") ?? ""}`, href:esportsHref(event.game,`events/${event.slug}`), ...artwork, logoBackground:event.logoBackground??artwork.logoBackground, winnerPhotoSrc:winner && event.bannerKind !== "logo" ? event.bannerSrc : undefined, winnerPhotoPosition:event.searchImagePosition ?? (event.slug === "bmsd-2026" ? "70% 30%" : "center 30%"), winnerName:winner?.team, tags:eventTags(event.game,"Completed",event.listingTags) });
  }
  if (data.bgmi && !(data.completedEvents ?? []).some(event => event.game === "bgmi" && (data.bgmi!.id === event.id || data.bgmi!.id.startsWith(`${event.id}-`)))) {
    const artwork = Object.entries(eventLogos).find(([slug]) => data.bgmi!.id.startsWith(slug))?.[1] ?? gameLogo("bgmi");
    entries.push({ kind:"event", label:data.bgmi.event, detail:"BGMI · Live feed", keywords:data.bgmi.fullName, href:esportsHref("bgmi"), ...artwork, tags:eventTags("bgmi") });
  }
  for (const event of data.events) {
    if (eventIds.has(event.id)) continue;
    eventIds.add(event.id);
    const winner = event.status === "Completed" ? event.winner : undefined;
    entries.push({ kind:"event", label:event.name, detail:event.stage, keywords:gameName(event.game), href:esportsHref(event.game,`${event.sides ? "matches" : "events"}/preview`,{fixture:event.id}), logoSrc:event.logoSrc??gameLogo(event.game).logoSrc, logoBackground:event.logoBackground??gameLogo(event.game).logoBackground, logoTone:event.logoSrc?undefined:gameLogo(event.game).logoTone, winnerPhotoSrc:winner?.photoSrc, winnerPhotoPosition:winner?.photoPosition??"center 30%", winnerName:winner?.name, tags:eventTags(event.game,event.status,event.listingTags) });
  }
  for (const event of data.scheduledEvents ?? []) {
    entries.push({kind:"event",label:event.name,detail:event.dates,keywords:`${gameName(event.game)} ${event.id}`,href:esportsHref(event.game,eventDetailSection(event)),...gameLogo(event.game),tags:eventTags(event.game,event.status,[{kind:"tier",label:event.tier??"S-Tier"}])});
  }
  return entries;
}

export function searchEsports(data: PreviewData, query: string): EsportsSearchEntry[] {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  return esportsSearchEntries(data).filter(entry => `${entry.label} ${entry.keywords}`.toLowerCase().includes(term)).slice(0,8);
}
