import type { GameId } from "./types";
import { esportsGames } from "./types";
import { officialGameWebsite } from "./official-sites";

export function stagePosterGame(game?: GameId) {
  return esportsGames.find(item => item.id === game)?.label ?? "Esports";
}

export function stagePosterOfficialUrl(game?: GameId) {
  return game ? officialGameWebsite[game] : officialGameWebsite.bgmi;
}
