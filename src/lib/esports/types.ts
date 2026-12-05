export const esportsPlatforms: { label: string; games: GameId[] }[] = [
  { label: "Mobile", games: ["bgmi", "pubgm", "ffmax", "codm"] },
  { label: "PC", games: ["valorant", "cs2", "pubg"] },
];

export type GameId = "bgmi" | "pubgm" | "ffmax" | "codm" | "valorant" | "cs2" | "pubg";
export type FeedStatus = "Live" | "Upcoming" | "Completed";
export type EsportsView = "live" | "ongoing" | "past" | "rankings" | "lineups" | "news" | "calendar" | "event" | "match";

export const esportsGames: { id: GameId; label: string; short: string; format: "br" | "tactical"; logo: string }[] = [
  { id: "bgmi", label: "BGMI", short: "BGMI", format: "br", logo: "bgmi.webp" },
  { id: "pubgm", label: "PUBG Mobile", short: "PUBGM", format: "br", logo: "pubg.webp" },
  { id: "ffmax", label: "FF MAX", short: "FF MAX", format: "br", logo: "free-fire.webp" },
  { id: "codm", label: "COD Mobile", short: "CODM", format: "tactical", logo: "cod-mobile.webp" },
  { id: "valorant", label: "Valorant", short: "VAL", format: "tactical", logo: "valorant.webp" },
  { id: "cs2", label: "CS2", short: "CS2", format: "tactical", logo: "counter-strike.webp" },
  { id: "pubg", label: "PUBG PC", short: "PUBG", format: "br", logo: "pubg.webp" },
];

export const esportsLinks = [
  { label: "Live Feed", href: "/esports", view: "live" },
  { label: "Ongoing", href: "/esports/ongoing", view: "ongoing" },
  { label: "Past Events", href: "/esports/past-events", view: "past" },
  { label: "Rankings", href: "/esports/rankings", view: "rankings" },
  { label: "Lineups", href: "/esports/lineups", view: "lineups" },
  { label: "News Feed", href: "/esports/news", view: "news" },
  { label: "Calendar", href: "/esports/calendar", view: "calendar" },
] as const;

export interface FeedEvent {
  id: string;
  logoSrc?: string;
  logoVariants?: { light: string; dark: string };
  logoBackground?: string;
  winner?: { name:string; photoSrc:string; photoPosition?:string };
  listingTags?: { kind:"game"|"series"|"tier"; label:string }[];
  game: GameId;
  name: string;
  stage: string;
  status: FeedStatus;
  scope: "India" | "Global";
  category: "Official" | "Community";
  time: string;
  map: string;
  teams: number;
  score?: [number, number];
  sides?: [string, string];
  checkpointDate?: string;
}

export interface Standing {
  countryCode?: string;
  team: string;
  code: string;
  played: number;
  wins: number;
  placement: number;
  eliminations: number;
  points: number;
  bonusPoints?: number;
}

export interface ArchiveEvent {
  id: string;
  game: GameId;
  name: string;
  year: number;
  scope: "India" | "Global";
  category: "Official" | "Community";
  winner: string;
  dates: string;
}

export interface PreviewData {
  competitions?: import("./competition").PublishedCompetition[];
  searchEntries?:import("./search").EsportsSearchEntry[];
  rankings?:import("./rankings").RankingBoard[];
  events: FeedEvent[];
  standings: Standing[];
  archive: ArchiveEvent[];
  bgmi?: BmsdCheckpoint;
  valorant?: ValorantCheckpoint;
  completedEvents?: CompletedEsportsEvent[];
  scheduledEvents?: ScheduledEsportsEvent[];
  pubgmFeed?: PubgmOfficialFeed;
  liveFeeds?: Partial<Record<GameId,PubgmOfficialFeed>>;
  news?: Partial<Record<GameId,EventNewsEntry[]>>;
}

export interface ScheduledEsportsEvent {
  trailers?:EventTrailer[];
  trailerUrl?:string;
  customTags?: import("./event-badge").EventBadge[];
  statusBadge?: import("./event-badge").EventBadge;
  id: string;
  game: GameId;
  name: string;
  status: "Ongoing" | "Upcoming";
  dates: string;
  startsOn?: string;
  endsOn?: string;
  venue: string;
  prizePool: string;
  prizeAmount?: number;
  prizeCurrency?: "INR" | "USD" | "CNY";
  sources: { label: string; url: string }[];
  tier?: "A-Tier" | "S-Tier";
  logoSrc?: string;
  logoVariants?: { light: string; dark: string };
  logoBackground?: string;
  teamCount?: number;
  organizers?: string[];
  overview?: string;
  formatNotes?: string[];
  lastImportedAt?: string;
  isLive?: boolean;
  bannerSrc?: string;
  bannerCredit?: string;
  bannerSource?: string;
  bannerIsWinner?: boolean;
  bannerFit?: "contain";
  bannerKind?: "photo"|"logo";
  bannerBackground?: string;
}

export interface CompletedEsportsEvent {
  showTeamFlags?: boolean;
  trailers?:EventTrailer[];
  trailerUrl?:string;
  datesLabel?: string;
  customTags?: import("./event-badge").EventBadge[];
  statusBadge?: import("./event-badge").EventBadge;
  plannedCounts?: {teams:number|null;finalists:number|null;stages:number|null;matches:number|null};
  status?: "Ongoing";
  lastImportedAt?: string;
  id: string;
  logoSrc?: string;
  logoVariants?: { light: string; dark: string };
  logoBackground?: string;
  slug: string;
  game: GameId;
  name: string;
  bannerSrc: string;
  bannerCredit?: string;
  bannerAlt?: string;
  bannerKind?: "photo" | "logo";
  bannerPosition?: string;
  cardBannerSrc?: string;
  bannerBackground?: string;
  cardBannerBackground?: string;
  searchImagePosition?: string;
  listingTags?: { kind: "game" | "series" | "tier"; label: string }[];
  startsOn: string;
  endsOn: string;
  prizePool: string;
  /** Legacy amount field names are retained; amounts use this native currency. */
  prizeCurrency?: "INR" | "USD" | "CNY";
  prizePoolInr: number;
  teamPrizePoolInr: number;
  awardPrizePoolInr: number;
  podium: EventPodiumFinish[];
  awards: EventPlayerAward[];
  honoraryAwards?: { id: string; title: string; playerName: string; teamId: string; description: string }[];
  teamAwards?: { id: string; title: string; teamId: string; prizeInr: number }[];
  coverageNote?: string;
  championRush?: { threshold: number | null; headstart: boolean };
  organizers?: string[];
  checkpoint: BmsdCheckpoint;
  archive?: EventArchiveData;
  articleLinks?: EventArticleLink[];
  news?: EventNewsEntry[];
}

export type EventArticleLink = { id: string; verifiedOn: string | null };

export interface EventNewsEntry {
  articlePath?: string;
  displayAt?:string;
  eventId?:string;
  eventName?:string;
  id: string;
  publishedOn: string;
  occurredOn?: string;
  verifiedOn: string;
  category: string;
  categoryColor?:string;
  publishedAt?:string;
  charts?:NonNullable<EventNewsEntry["chart"]>[];
  images?:{src:string;alt:string}[];
  title: string;
  summary: string;
  metrics?: { label: string; value: string }[];
  chart?: { title: string; unit: string; points: { label: string; value: number }[] };
  note?: string;
  sources: { label: string; url: string }[];
}

export interface EventRosterMember {
  entityId?: string;
  id: string;
  name: string;
  role: string;
  isIgl: boolean;
  isStaff: boolean;
}

export interface EventArchiveTeam {
  countryCode?: string;
  entityId?: string;
  id: string;
  name: string;
  code: string;
  logoSrc: string;
  logoBackground?: string;
  seed: number;
  seedLabel: string;
  finalRank?: number;
  prizeInr: number;
  roster: EventRosterMember[];
  qualifications: string[];
}

export interface EventArchiveMatch {
  id: string;
  stageId: string;
  number: number;
  overallNumber: number;
  map: string;
  startsAt: string;
  timeKnown?: boolean;
  group: string;
  results: { teamId: string; rank: number; finish: number; position: number; bonus?: number; total: number | null; reportedTotal?: number }[];
}

export interface EventArchiveData {
  id: string;
  organizers: string[];
  mode: string;
  environment: string;
  season: number;
  lobbySize?: number;
  winLabel?: "Booyah";
  maps: string[];
  placementPoints: Record<string,number>;
  tieBreakers: string[];
  teams: EventArchiveTeam[];
  stages: EventArchiveStage[];
  matches: EventArchiveMatch[];
  players: { id: string; name: string; teamId: string; role: string; matches: { matchId: string; finish: number }[] }[];
  teamPrizes: { id: string; rank: number; teamId: string; prizeInr: number }[];
  partners: { role: string; name: string }[];
  sources: { label: string; url: string }[];
  scoringNotes?: string[];
  finalsRoutes?: { stageId: string; title: string; places: number; teamIds: string[]; description: string }[];
  /** Published stage totals, kept separate from per-match scorecards. */
  playerTotals?: { stageId: string; complete: boolean; rows: { id: string; name: string; teamId: string; rank: number; played: number; finish: number; max?: number|null; zero?: number|null; fivePlus?: number|null; damage: number|null; knocks: number | null; assists: number|null }[] };
}

export interface EventArchiveStage {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  teamCount: number | null;
  matchCount: number | null;
  matchesPerTeam?: number;
  rules: { group: string; rank: string; destination: string }[];
  groups: { name: string; teamIds: string[] }[];
  /** Explicit entrants allow coverage to begin at any stage. */
  teamIds?: string[];
  directTeamIds?: string[];
  lobbySize?: number;
  days?: { day: number; date: string; matches: number }[];
  /** A lobby combines groups (A + B) or contains the whole stage field. */
  lobbies?: { id: string; name: string; groupNames: string[] }[];
  smash?: { day: number; threshold: number | null; minMatches: number; maxMatches: number; championTeamId?: string; decidedAfterMatch?: number };
  advancement?: { id: string; targetStageId: string; label: string; places: number; teamIds: string[] }[];
  /** Verified totals through a match, never synthetic per-match scorecards. */
  baseline?: { throughMatch: number; sourceUrl: string; checkedAt: string; rows: { teamId: string; played: number; wins: number; placement: number; eliminations: number; bonus: number }[] };
}

export interface EventPodiumFinish {
  photoComposed?: boolean;
  photoBackground?: string;
  id: string;
  rank: 1 | 2 | 3;
  teamId: string;
  prizeInr: number;
  photoSrc?: string;
  photoAlt?: string;
  photoPosition?: string;
  photoKind?: "photo" | "logo";
  playerPhotos?: { name: string; src: string }[];
}

export interface EventPlayerAward {
  photoComposed?: boolean;
  photoBackground?: string;
  id: string;
  title: string;
  playerName: string;
  teamId: string;
  photoSrc?: string;
  photoKind?: "portrait" | "ceremony" | "logo";
  photoPosition?: string;
  prizeInr: number;
  scope: "Tournament" | "Grand Finals";
  description: string;
  rewardLabel?: string;
}

export interface TacticalSeries {
  sides: [string, string];
  score: [number, number];
  bestOf: number;
  stage: string;
  round: number;
  clock?: string;
  phase?: string;
  finalOpponent?: string;
  maps: { name: string; score?: [number, number]; status: FeedStatus }[];
}

export interface ValorantCheckpoint extends TacticalSeries {
  event: string;
  date: string;
  venue: string;
  timeIST: string;
  teams: { name: string; code: string; players: string[] }[];
  veto: { team: string; action: "Ban" | "Pick" | "Decider"; map: string }[];
  sources: { label: string; url: string }[];
  priorMatches: { stage: string; date: string; sides: [string, string]; score: [number, number] }[];
}

export interface BmsdTeam extends Standing {
  id: string;
  rank: number;
  logoSrc: string;
  logoBackground?: string;
  qualifiedThrough: "Direct qualifiers" | "Semifinals" | "Last chance" | "Survival Stage" | "Super Weekend 2" | "Playoffs";
  qualificationPath?: string[];
  roster?: EventRosterMember[];
}

export type BmsdMatch = { id: string; number: number; dayMatchNumber: number; map: string; resultRecorded?: boolean } & (
  { status: "Completed"; winnerId: string; points: number; finishPoints: number; positionPoints: number; bonusPoints?: number } |
  { status: "Next" | "Upcoming" | "Live" | "Pending"; winnerId?: never; points?: never; finishPoints?: never; positionPoints?: never; bonusPoints?: never }
);

export type EventTrailer={id:string;provider:"youtube";language:string;videoId:string;title:string;channelName:string;kind:"trailer"};

export interface BmsdBroadcast {
  stageId?: string;
  date?: string;
  id: string;
  provider: "youtube";
  language: string;
  videoId: string;
  title: string;
  channelName: string;
  kind: "live" | "recording";
}

export interface BmsdPastDay {
  standings?: {teams:BmsdTeam[];after:number};
  id: string;
  day: number;
  date: string;
  matches: BmsdMatch[];
  broadcasts: BmsdBroadcast[];
  broadcastLinks?: { title: string; url: string; channelName: string }[];
  sources: { label: string; url: string }[];
}

export type BmsdPastDayOverride = { id: string } & Partial<Omit<BmsdPastDay, "id" | "matches" | "broadcasts">> & {
  matches?: ({ id: string } & Partial<Omit<BmsdMatch, "id">>)[];
  broadcasts?: ({ id: string } & Partial<Omit<BmsdBroadcast, "id">>)[];
};

export interface BmsdCheckpoint {
  eventLogoSrc?:string;
  eventLogoVariants?:{light:string;dark:string};
  id: string;
  event: string;
  fullName: string;
  stage: string;
  venue: string;
  stageStartsOn: string;
  stageEndsOn: string;
  stageMatchCount: number;
  day: number;
  date: string;
  completedMatches: number;
  standingsAfter: number;
  standingsDay: number;
  standingsDate: string;
  verifiedOn?: string;
  winLabel?: "Booyah";
  standingsNote?: string;
  teams: BmsdTeam[];
  matches: BmsdMatch[];
  broadcasts: BmsdBroadcast[];
  broadcastLinks?: { title: string; url: string; channelName: string }[];
  pastDays: BmsdPastDay[];
  qualificationStages: BmsdQualificationStage[];
  smashRule: BmsdSmashRule;
  sources: { label: string; url: string }[];
  provider?: { name: string; checkedAt: string; note: string; stageId?: string };
}

export interface PubgmOfficialFeed {
  competitionFeeds?: import("./competition").PublishedCompetition[];
  state: "connected" | "unavailable";
  checkedAt: string;
  message: string;
  checkpoint?: BmsdCheckpoint;
  lastImportedAt?: string;
  publication?: string;
  otherLiveFeeds?: PubgmOfficialFeed[];
  otherStageFeeds?: PubgmOfficialFeed[];
  stageFeed?: {eventId:string;stageId:string;enabled:boolean;showLiveBadge?:boolean;eventStatus:"upcoming"|"ongoing"|"completed"};
  liveMatch?: { eventId:string; stageId:string; matchId:string; status:"live"|"completed"|"upcoming"|"break"; observedAt:string; source:string; expiresAt?:string };
}

export interface BmsdQualificationStage {
  id: string;
  title: string;
  startsOn: string;
  endsOn: string;
  entrants: number;
  description: string;
  finalistRoute?: BmsdTeam["qualifiedThrough"];
  advances: { targetId: string | null; count: number; label: string }[];
}

export interface BmsdSmashRule {
  championTeamId?: string;
  decidedAfterMatch?: number;
  enabled?: boolean;
  threshold?: number;
  enabledFromDay: number;
  thresholdAfterMatch: number;
  thresholdOffset: number;
  finalMatch: number;
}

/** Explicit field overrides; deleting an override returns that field to provider data. */
export interface BmsdAdminOverrides {
  event?: Partial<Omit<BmsdCheckpoint, "id" | "teams" | "matches" | "broadcasts" | "pastDays" | "qualificationStages" | "smashRule">>;
  teams?: ({ id: string } & Partial<Omit<BmsdTeam, "id">>)[];
  matches?: ({ id: string } & Partial<Omit<BmsdMatch, "id">>)[];
  broadcasts?: ({ id: string } & Partial<Omit<BmsdBroadcast, "id">>)[];
  pastDays?: BmsdPastDayOverride[];
  qualificationStages?: ({ id: string } & Partial<Omit<BmsdQualificationStage, "id">>)[];
  smashRule?: Partial<BmsdSmashRule>;
}
