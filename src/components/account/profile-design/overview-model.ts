export type DashboardGame = {
  id: string;
  name: string;
  genre: string;
  art: string;
  category: string;
  description: string;
};

/** Largest-remainder rounding keeps the displayed category shares at exactly 100%. */
export function categoryShares(games: Pick<DashboardGame, "category">[]) {
  if (!games.length) return [];
  const counts = new Map<string, number>();
  for (const game of games) counts.set(game.category, (counts.get(game.category) ?? 0) + 1);
  const rows = [...counts].map(([label, count]) => ({ label, raw: count / games.length * 100, value: Math.floor(count / games.length * 100) }));
  const ranking = rows.map((row, index) => ({ index, remainder: row.raw - row.value })).sort((a, b) => b.remainder - a.remainder);
  const remainder = 100 - rows.reduce((sum, row) => sum + row.value, 0);
  for (let index = 0; index < remainder; index++) rows[ranking[index].index].value++;
  return rows.map(({ label, value }) => ({ label, value }));
}
