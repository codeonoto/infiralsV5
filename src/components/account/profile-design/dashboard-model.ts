export const playtimeBuckets = ["10+", "50+", "100+", "500+", "1000+"] as const;
export type PlaytimeBucket = typeof playtimeBuckets[number];
export type GameProgress = {
  completion: number;
  playtime: PlaytimeBucket | `${number}` | null;
  status: "Playing" | "Played" | "Want to play";
};

// Local design interaction, not a production persistence contract.
export function reorderGames(order: string[], from: string, to: string): string[] {
  const source = order.indexOf(from);
  const target = order.indexOf(to);
  if (source < 0 || target < 0 || source === target) return order;
  const next = [...order];
  next.splice(source, 1);
  next.splice(target, 0, from);
  return next;
}

export function boundedPercent(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0;
}
