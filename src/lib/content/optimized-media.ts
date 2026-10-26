// These lossless derivatives decode to the same pixels as the approved PNGs.
const pmgoPosterNames = new Set([
  "day1-standings", "day2-standings", "day3-standings",
  "format-flow", "group-a-field", "group-b-field", "bmic-pathway", "finals-field",
]);
const prefix = "/assets/news/pmgo-2026-s2/";

export function optimizedPosterSource(src: string) {
  if (!src.startsWith(prefix) || !src.endsWith(".png")) return src;
  const name = src.slice(prefix.length, -4);
  return pmgoPosterNames.has(name) ? `${prefix}${name}.webp` : src;
}
