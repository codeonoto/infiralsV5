import type { GameId } from "./types";

type MapAppearance = { tint: string; focus: string };

const pubgMaps = new Map<string, MapAppearance>([
  ["deston", { tint: "#3b6482", focus: "48%" }],
  ["erangel", { tint: "#167477", focus: "64%" }],
  ["karakin", { tint: "#a35b43", focus: "46%" }],
  ["miramar", { tint: "#bb773a", focus: "37%" }],
  ["paramo", { tint: "#775b83", focus: "35%" }],
  ["rondo", { tint: "#6b9647", focus: "63%" }],
  ["sanhok", { tint: "#278457", focus: "46%" }],
  ["taego", { tint: "#8e7748", focus: "57%" }],
  ["vikendi", { tint: "#5c80ac", focus: "43%" }],
]);
const freeFireMaps = new Map<string, MapAppearance>([
  ["alpine", { tint: "#48769b", focus: "50%" }],
  ["bermuda", { tint: "#3d926e", focus: "51%" }],
  ["bermudaremastered", { tint: "#429991", focus: "57%" }],
  ["kalahari", { tint: "#b04b29", focus: "42%" }],
  ["nexterra", { tint: "#327fa3", focus: "42%" }],
  ["purgatory", { tint: "#74763d", focus: "56%" }],
]);

export function matchMapArtwork(game: GameId, map: string) {
  const key = map.toLowerCase().replace(/[^a-z0-9]/g, "");
  const directory = game === "ffmax" ? "ffmax" : game === "bgmi" || game === "pubgm" || game === "pubg" ? "pubg" : null;
  if (!directory) return;
  const appearance = (directory === "ffmax" ? freeFireMaps : pubgMaps).get(key);
  return appearance && { ...appearance, src: `/assets/esports/maps/${directory}/${key}.webp` };
}
