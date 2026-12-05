import "server-only";
import { cache } from "react";
import { localPilotRepository } from "./staged-event-server";
import { defaultGameDisplay } from "./game-display";
import type { GameId } from "./types";

export const gameDisplaySettings = cache(async (game: GameId) =>
  await localPilotRepository()?.gameDisplay(game) ?? defaultGameDisplay);
