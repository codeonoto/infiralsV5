/** The first specific genre among Steam's strongest tags wins over secondary tags. */
export function steamGameCategory(tags: { tagid: number }[], genres: string[]) {
  const categories: Record<number, string> = { 1663: "FPS", 1664: "Puzzle", 29482: "Souls", 1718: "MOBA", 122: "RPG", 9: "Strategy" };
  for (const tag of tags.slice(0, 5)) if (categories[tag.tagid]) return categories[tag.tagid];
  if (genres.includes("Sports")) return "Sports";
  if (genres.includes("RPG")) return "RPG";
  if (genres.includes("Strategy")) return "Strategy";
  if (genres.includes("Adventure")) return "Adventure";
  if (genres.includes("Casual")) return "Arcade";
  return "Action";
}
