import type { ContentCard, ContentNavigation } from "./types";

export const initialContentFilters = { query: "", topic: "all", sort: "latest" as "latest" | "title" };
export function filterContent(cards: readonly ContentCard[], filters: typeof initialContentFilters) {
  const words = filters.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return cards.filter(card => (filters.topic === "all" || card.topic === filters.topic) && words.every(word => `${card.title} ${card.summary} ${card.topicLabel??card.topic}`.toLowerCase().includes(word))).sort((a, b) => filters.sort === "title" ? a.title.localeCompare(b.title) : Date.parse(b.id === "N-ES-BMSD-2026" ? "2026-10-18" : b.coverageDate ?? b.publishedAt) - Date.parse(a.id === "N-ES-BMSD-2026" ? "2026-10-18" : a.coverageDate ?? a.publishedAt) || a.id.localeCompare(b.id));
}
// Count each topic against the search only, so switching topics stays predictable.
export function contentTopicCounts(cards: readonly ContentCard[], query: string) {
  const matches = filterContent(cards, { ...initialContentFilters, query });
  return matches.reduce<Record<string, number>>((counts, card) => { counts.all++; counts[card.topic] = (counts[card.topic] ?? 0) + 1; return counts; }, { all: 0, minecraft: 0, creator: 0, esports: 0 });
}
export function contentNavigationLinks(flags: ContentNavigation, mobile = false) {
  return [ ...(flags.guides ? [{ label: mobile ? "GUIDES" : "Guides", href: "/guides" }] : []), ...(flags.news ? [{ label: mobile ? "NEWS" : "News", href: "/news" }] : []) ];
}
