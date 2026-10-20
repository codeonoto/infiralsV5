import {withCurrentGameIcon} from "@/lib/member-profile/current-game-icons.mjs";
import {gameRankNames} from "@/lib/member-profile/game-rank-system.mjs";
import descriptions from "@/content/profile-game-descriptions.json";
import importedGames from "@/content/profile-game-catalog.json";
import type { DashboardGame } from "./overview-model";

export type LibraryGame = DashboardGame & { libraryGroup?: "story" | "fps"; platformOverride?: "mobile" | "pc"; icon: string; iconTone?: "dark"; mobile?: boolean; categories?: string[]; ranked: boolean; rankSystem: string; provider: string; storeUrl: string; isFree: boolean; catalogSource?: "rawg" };
export type LibraryRecord = { gameId: string; libraryGroup?: "story" | "fps"; platform?: "mobile" | "pc"; game?: LibraryGame; favorite?: boolean; username: string; mode: "manual" | "linked"; source?: "steam"; steamImportAvailable?: boolean; completionStatus?: "available" | "private" | "unsupported" | "unavailable"; importedAt?: string; achievementsUnlocked?: number | null; achievementsTotal?: number | null; provider: string; hours: number | null; completion: number | null; rank: string; status: "Playing" | "Played" | "Want to play" };
export type RankOption = { name: string; level: number; icon?: string };

const baseGames: LibraryGame[] = [
  { id: "minecraft", name: "Minecraft", category: "Sandbox", genre: "Sandbox · Survival", description: "", art: "/assets/landing/services/minecraft.webp", icon: "/assets/profile-design/games/minecraft-square-icon.png", ranked: false, rankSystem: "", provider: "manual", storeUrl: "https://www.minecraft.net/", isFree: false },
  { id: "valorant", name: "VALORANT", category: "FPS", genre: "Tactical shooter", description: "", art: "/assets/esports/games/valorant.webp", icon: "/assets/profile-design/games/valorant-icon.webp", ranked: true, rankSystem: "valorant", provider: "riot", storeUrl: "https://playvalorant.com/en-us/", isFree: true },
  { id: "cyberpunk", name: "Cyberpunk 2077", category: "AAA", genre: "Open-world RPG", description: "", art: "/assets/profile-design/games/cyberpunk.jpg", icon: "/assets/profile-design/games/cyberpunk-icon.webp", ranked: false, rankSystem: "", provider: "steam", storeUrl: "https://store.steampowered.com/app/1091500/", isFree: false },
  { id: "elden", name: "Elden Ring", category: "Souls", genre: "Action RPG", description: "", art: "/assets/profile-design/games/elden-ring.jpg", icon: "/assets/profile-design/games/elden-ring-icon.webp", ranked: false, rankSystem: "", provider: "steam", storeUrl: "https://store.steampowered.com/app/1245620/", isFree: false },
  { id: "rdr", name: "Red Dead Redemption 2", category: "AAA", genre: "Adventure", description: "", art: "/assets/profile-design/games/red-dead.jpg", icon: "/assets/profile-design/games/red-dead-icon.webp", ranked: false, rankSystem: "", provider: "steam", storeUrl: "https://store.steampowered.com/app/1174180/", isFree: false },
  { id: "hades", name: "Hades", category: "Arcade", genre: "Roguelike", description: "", art: "/assets/profile-design/games/hades.jpg", icon: "/assets/profile-design/games/hades-icon.webp", ranked: false, rankSystem: "", provider: "steam", storeUrl: "https://store.steampowered.com/app/1145360/", isFree: false },
];
export const profileGameCatalog: LibraryGame[] = [...baseGames, ...importedGames].map(game => withCurrentGameIcon({ ...game, description: (descriptions as Record<string, string>)[game.id] || game.description }));
export function libraryGame(record: LibraryRecord) { const game = record.game ?? profileGameCatalog.find(game => game.id === record.gameId); return game ? withCurrentGameIcon({ ...game, ...(record.libraryGroup ? {libraryGroup:record.libraryGroup} : {}), ...(record.platform ? {mobile:record.platform === "mobile",platformOverride:record.platform} : {}) }) as LibraryGame : undefined; }
export const initialGameLibrary: LibraryRecord[] = baseGames.filter(game => game.id !== "minecraft").map((game, index) => ({ gameId: game.id, username: "PlayerOne", mode: "manual", provider: game.provider, hours: [100, 50, 50, 100, 10][index], completion: game.ranked ? null : [0, 64, 38, 100, 100][index], rank: game.ranked ? "Unranked" : "", status: index > 2 ? "Played" : "Playing" }));


export function gameRanks(game: LibraryGame): RankOption[] {
  return gameRankNames(game).map((name, level) => ({ name, level }));
}
export function rankScore(game: LibraryGame, rank: string) {
  const options = gameRanks(game); const value = options.find(item => item.name === rank)?.level ?? 0;
  return value / Math.max(1, ...options.map(item => item.level));
}
export function suggestedGames(records: LibraryRecord[]): LibraryGame[] {
  const counts = new Map<string, number>();
  records.forEach(record => { const category = libraryGame(record)?.category; if (category) counts.set(category, (counts.get(category) ?? 0) + 1); });
  return profileGameCatalog.filter(game => !records.some(record => record.gameId === game.id)).sort((a, b) => (counts.get(b.category) ?? 0) - (counts.get(a.category) ?? 0)).slice(0, 5);
}
