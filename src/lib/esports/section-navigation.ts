import type { EsportsView, GameId } from "./types";
import { eventSection } from "./event-sections";

export type EsportsPageView = "empty" | "data";
export type EsportsQuery = Record<string, string | string[] | undefined>;
const gameSlugs: Record<GameId, string> = { bgmi:"bgmi", pubgm:"pubg-mobile", ffmax:"free-fire-max", codm:"call-of-duty-mobile", valorant:"valorant", cs2:"cs2", pubg:"pubg-pc" };
export const esportsEventAliases = [
  { game: "ffmax", source: "ffmax-free-fire-max-india-cup-2026-fall-cf60b63c", destination: "ffmic-2026-fall" },
] as const;

export function isEsportsEventAlias(game: GameId, id: string) {
  return esportsEventAliases.some(alias => alias.game === game && alias.source === id);
}

export const queryValue = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
export function esportsGame(value?: string): GameId | undefined {
  return (Object.keys(gameSlugs) as GameId[]).find(game => game === value || gameSlugs[game] === value);
}
export function gameFromEsportsPath(path: string): GameId | undefined {
  const segments=path.split("/").filter(Boolean);
  return segments[0] === "esports" ? esportsGame(segments[1]) : undefined;
}
export function esportsHref(game: GameId, section = "", query: EsportsQuery = {}): string {
  const params=new URLSearchParams();
  for(const [key,value] of Object.entries(query)) {
    if(key === "game" || key === "canvas" || value === undefined)continue;
    for(const item of Array.isArray(value)?value:[value])params.append(key,item);
  }
  return `/esports/${gameSlugs[game]}${section ? "/"+section : ""}${params.size ? "?"+params : ""}`;
}
export function esportsRoute(segments: string[] = []): { view: EsportsView; eventSlug?: string; ongoing?:boolean } | undefined {
  if(!segments.length)return {view:"live"};
  if(segments.length === 1) {
    const view=segments[0] === "events" ? "past" : segments[0] === "ongoing" ? "ongoing" : segments[0] === "rankings" ? "rankings" : segments[0] === "lineups" ? "lineups" : segments[0] === "news" ? "news" : segments[0] === "calendar" ? "calendar" : undefined;
    return view ? {view} : undefined;
  }
  if(segments.length === 2 && segments[0] === "events")return segments[1] === "preview" ? {view:"event"} : {view:"event",eventSlug:segments[1]};
  if(segments.length === 2 && segments[0] === "ongoing")return {view:"event",eventSlug:segments[1],ongoing:true};
  if(segments.length === 2 && segments[0] === "matches" && segments[1] === "preview")return {view:"match"};
}
export function esportsRequestState(query: { game?: string; canvas?: string }) {
  return { initialGame: esportsGame(query.game) ?? "bgmi", initialContentMode: "data" as const };
}
export function normalizeEventTab(value?: string) {
  return eventSection(value);
}
export function legacyEsportsHref(path: string, query: EsportsQuery = {}, fallbackGame: GameId = "bgmi"): string {
  const game=esportsGame(queryValue(query.game)) ?? fallbackGame;
  const section=path.replace(/^\/esports\/?/, "");
  const clean={...query};
  if(section === "components" || queryValue(clean.section) === "components") {
    for(const key of ["section","fixture","tab"])delete clean[key];
    return esportsHref(game,"",clean);
  }
  return esportsHref(game,section === "past-events" ? "events" : section,clean);
}
export function isComponentsSection(href: string): boolean {
  const url = new URL(href, "http://esports.local");
  return url.pathname === "/esports/components" || url.searchParams.get("section") === "components";
}
export function pageViewSelectionHref(href: string, mode: EsportsPageView): string {
  const url = new URL(href, "http://esports.local");
  const game=gameFromEsportsPath(url.pathname) ?? esportsGame(url.searchParams.get("game") ?? undefined) ?? "bgmi";
  const query=Object.fromEntries(url.searchParams);
  for(const key of ["section","fixture","tab"])delete query[key];
  query.canvas=mode === "empty" ? "empty" : "data";
  return esportsHref(game,"",query);
}
export function gameSelectionHref(href: string, game: GameId, { hasRankings = true } = {}): string {
  const url = new URL(href, "http://esports.local");
  const current=gameFromEsportsPath(url.pathname);
  const section=current ? url.pathname.split("/").slice(3).join("/") : url.pathname.replace(/^\/esports\/?/, "");
  const components=isComponentsSection(href);
  const available = ["events", "past-events", "ongoing", "rankings", "lineups", "news", "calendar"].includes(section)
    && (section !== "rankings" || hasRankings);
  const destination = !components && available ? (section === "past-events" ? "events" : section) : "";
  const query=Object.fromEntries(url.searchParams);
  for(const key of ["section","fixture","tab"])delete query[key];
  if(components)query.canvas="data";
  return esportsHref(game,destination,query);
}
