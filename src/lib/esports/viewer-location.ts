import { esportsHref, queryValue, type EsportsQuery } from "./section-navigation";
import type { GameId } from "./types";

export type EsportsViewerLocation = { event?: string; stage?: string; day?: string; team?: string };

export function esportsViewerLocation(query: EsportsQuery): EsportsViewerLocation {
  const id = (value: string | string[] | undefined) => {
    const first = queryValue(value);
    return first && /^[a-z0-9_.:-]{1,100}$/i.test(first) ? first : undefined;
  };
  const day = queryValue(query.day);
  return { event: id(query.event), stage: id(query.stage), team: id(query.team),
    day: day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined };
}

export function esportsLiveViewHref(game: GameId, target: EsportsViewerLocation) {
  return esportsHref(game, "", target);
}
