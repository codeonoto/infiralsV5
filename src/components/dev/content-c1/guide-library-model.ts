export type GuideBrief = {
  id: string;
  topic: "Minecraft" | "Creator" | "Esports";
  tone: string;
  title: string;
  summary: string;
  focus: string;
  preview?: boolean;
};

export type LibraryFilters = {
  query: string;
  topic: "All" | GuideBrief["topic"];
  availability: "all" | "preview" | "planned";
  sort: "collection" | "title";
  page: number;
};

export const GUIDE_PAGE_SIZE = 6;
export const initialLibraryFilters: LibraryFilters = { query: "", topic: "All", availability: "all", sort: "collection", page: 0 };

export function selectGuidePage(briefs: readonly GuideBrief[], filters: LibraryFilters) {
  const words = filters.query.trim().toLocaleLowerCase("en").split(/\s+/).filter(Boolean);
  const matches = briefs.filter(brief => {
    const text = `${brief.title} ${brief.summary} ${brief.focus} ${brief.topic}`.toLocaleLowerCase("en");
    return (filters.topic === "All" || brief.topic === filters.topic)
      && (filters.availability === "all" || (filters.availability === "preview" ? !!brief.preview : !brief.preview))
      && words.every(word => text.includes(word));
  });
  if (filters.sort === "title") matches.sort((a, b) => a.title.localeCompare(b.title, "en"));
  const total = matches.length;
  const pageCount = Math.max(1, Math.ceil(total / GUIDE_PAGE_SIZE));
  const page = Math.max(0, Math.min(Number.isFinite(filters.page) ? Math.floor(filters.page) : 0, pageCount - 1));
  return { items: matches.slice(page * GUIDE_PAGE_SIZE, (page + 1) * GUIDE_PAGE_SIZE), total, pageCount, page, start: total ? page * GUIDE_PAGE_SIZE + 1 : 0, end: Math.min((page + 1) * GUIDE_PAGE_SIZE, total) };
}
