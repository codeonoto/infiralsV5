export type BlogTheme = "minecraft" | "creator" | "esports" | "wellbeing" | "education" | "other";
export function blogTheme(topic: string): BlogTheme {
  const key = topic.trim().toLowerCase();
  if (key === "minecraft") return "minecraft";
  if (["creator", "creators"].includes(key)) return "creator";
  if (["esport", "esports"].includes(key)) return "esports";
  if (key === "wellbeing") return "wellbeing";
  if (key === "education") return "education";
  return "other";
}
