export type GamingDay = { date: string; sessions: number; level: 0 | 1 | 2 | 3 | 4 };

// A fixed, synthetic year keeps server/client output identical. No provider data.
export const gamingActivitySample: GamingDay[] = Array.from({ length: 364 }, (_, index) => {
  const date = new Date(Date.UTC(2025, 9, 12 + index)).toISOString().slice(0, 10);
  const hash = (index * 29 + Math.floor(index / 7) * 17) % 31;
  const sessions = hash < 14 ? 0 : hash < 22 ? 1 : hash < 28 ? 2 : 3;
  return { date, sessions, level: sessions === 0 ? 0 : sessions === 1 ? 1 : sessions === 2 ? 3 : 4 };
});
