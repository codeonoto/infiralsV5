import {gameUsesRank} from "../../../lib/member-profile/game-rank-system.mjs";
export function usesGameRank(game: { category: string; name?: string; id?: string; rankSystem?: string }) { return gameUsesRank(game); }

export function minecraftPriority(game: { id?: string; name?: string }) {
  if (game.id === "minecraft" || game.name?.trim().toLowerCase() === "minecraft") return 0;
  if (game.id === "mobile-minecraft-pocket" || /^minecraft:? pocket edition$/i.test(game.name?.trim() ?? "")) return 1;
  return 2;
}
export function usesGamertag(game: Parameters<typeof usesGameRank>[0]) {
  return usesGameRank(game) || minecraftPriority(game) < 2;
}

export function gameLibraryGroup(game: Parameters<typeof usesGameRank>[0] & {libraryGroup?: "story" | "fps"}) { return game.libraryGroup ?? (usesGameRank(game) ? "fps" : "story"); }
