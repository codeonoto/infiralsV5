/** Public types contain only consented, reader-facing fields. No registry imports. */
export const contentTopics = ["valorant", "minecraft", "creator", "esports", "games"] as const;
export type ContentTopic = typeof contentTopics[number];
export type ContentKind = "guide" | "news";
export type ContentFormat = "how-to" | "checklist" | "story" | "weekly-roundup";
export const topicLabels: Record<ContentTopic, string> = { valorant: "VALORANT", minecraft: "Minecraft", creator: "Creator", esports: "Esports", games: "Games" };
export type Text = { text: string; href?: string };
export type Block =
  | { type: "paragraph"; text: Text[] }
  | { type: "heading"; id: string; title: string; level: 2 | 3 }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "step"; id: string; title: string; text: string }
  | { type: "code"; language: string; text: string; caption: string }
  | { type: "video"; provider: "youtube"; videoId: string; title: string }
  | { type: "image"; mediaId: string }
  | { type: "callout"; title: string; text: string }
  | { type: "table"; caption: string; columns: string[]; rows: string[][] }
  | { type: "source"; sourceId: string };
export type PublicMedia = { id: string; src: string; mobileSrc: string | null; alt: string; caption: string; credit: string; width: number; height: number };
export type PublicSource = { id: string; title: string; url: string; publisher: string; publishedAt: string | null; accessedAt: string };
export type PublicCorrection = { at: string; what: string; why: string; sourceIds: string[] };
export type ContentCard = { topicLabel?:string;accent?:string;coverStyle?:{objectPosition:string;transform:string;transformOrigin:string};relatedStyle?:{objectPosition:string;transform:string;transformOrigin:string}; id: string; kind: ContentKind; format: ContentFormat; topic: ContentTopic; path: string; title: string; summary: string; publishedAt: string; coverageDate?: string; shortTitle?: string; shortSummary?: string; updatedAt: string | null; hero: PublicMedia | null };
export type PublicArticle = ContentCard & {
  authorProfiles?: import("./author-profile").PublicAuthorProfile[];
  showPublishedTime?: boolean;
  body: Block[];
  contributors: { name: string; role: string; profile: string | null }[];
  sources: PublicSource[];
  media: PublicMedia[];
  evidence: { status: string; disclosure: string; testedVersions: string[]; lastVerifiedAt: string | null };
  corrections: PublicCorrection[];
  related: ContentCard[];
  community: { label: string; url: string } | null;
  guide: { prerequisites: string[]; outcome: string; troubleshooting: string } | null;
  news: { event: string; region: string; eventStart: string | null; eventEnd: string | null; timezone: string; status: string; factsAsOf: string; uncertainty: string; period: { start: string; end: string } | null; results: { game: string; organizer: string; event: string; outcome: string; sourceId: string }[] } | null;
};
export type ContentNavigation = { guides: boolean; news: boolean; minecraftGuides?: boolean };
