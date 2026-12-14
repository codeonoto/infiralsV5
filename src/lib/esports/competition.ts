import type { CompletedEsportsEvent, EventArticleLink, EventPlayerAward, EventPodiumFinish, GameId } from "./types";
import type { StudioArtwork } from "./studio-artwork";

export type CompetitionFormat = "battle-royale" | "tactical" | "codm";
export type CompetitionStatus = "unverified" | "upcoming" | "ongoing" | "completed" | "cancelled";
export type CompetitionSource = { url: string; label: string; checkedAt: string; retired?: true };
export type CompetitionEvidence = { field: string; quote: string; sourceUrl: string };
export type CompetitionTeam = {
  id: string; name: string; code?: string; countryCode?: string; logoBackground?: string; qualification?: string; sourceIds?: Record<string, string>;
  roster: { id: string; name: string; role: string; isIgl?: boolean; isStaff?: boolean; sourceIds?: Record<string, string> }[];
};
export type CompetitionAward = { title: string; recipient: string; recipientTeamId?: string; recipientPlayerId?: string; sourceUrl: string; photoSrc?: string; description?: string;
  editorArtwork?: StudioArtwork;
  presentation?: Pick<EventPlayerAward, "id" | "scope" | "photoKind" | "photoPosition" | "photoComposed" | "photoBackground" | "rewardLabel"> & { prizeInr?: number };
};
export type CompetitionPrizePayout = { place: number; amount: number; teamId?: string; stageId?: string };
export type CompetitionPodiumFinish = EventPodiumFinish & { editorArtwork?: StudioArtwork };
export type EventCardFinish = {
  teamId: string; name: string; rank: number; points?: number; logoSrc?: string; logoBackground?: string; smashWinner?: boolean;
};
export type CompetitionStanding = {
  stageId: string; throughMatch: number | null; sourceUrl: string; computed?: true; scorecardsOnly?: true; lobby?: string;
  recordedOn?: string; dayNumber?: number;
  rows: { teamId: string; rank: number; played: number | null; points: number; wins: number | null; eliminations: number | null; placementPoints?:number|null;bonusPoints?:number|null }[];
};
export type StandingsDivision = { fromRank:number; toRank:number; label:string; color?:string };
export type StageStandingsDisplay = {
  mode: "divisions" | "badges" | "none";
  divisions?: StandingsDivision[];
  smash?: { points:number; label:string; color?:string };
};
export type CompetitionStage = {
  id: string; name: string; format: string; rules: string[];
  groups?: { name: string; teamIds: string[] }[];
  schedule?: { startsOn: string; endsOn: string; days?: { day: number; date: string; matches: number }[] };
  advancement?: { targetStageId: string; label: string; places: number; teamIds: string[];
    scope?: "stage" | "group" | "day"; points?: "carry" | "reset"; topRanked?: true;
    standingsBadge?: "advance" | "second-chance" | "hidden"; standingsBadgeColor?: string }[];
  eliminatedTeamIds?: string[];
  eliminatedBadgeColor?: string;
  outcomesOn?: string;
  standingsDisplay?: StageStandingsDisplay;
  scoring?: { placementPoints: number[]; eliminationPoints: number; tieBreakers: ("wins" | "eliminations" | "placementPoints" | "lastMatchPlacement")[]; byGroup?: true };
};
export type CompetitionScoringPreset = {
  name: string;
  revision: number;
  scoring: Omit<NonNullable<CompetitionStage["scoring"]>, "byGroup">;
};
export type CompetitionFixture = {
  id: string; stageId: string; startsAt: string | null; label: string; sourceUrl: string;
  cancelled?: true;
  broadcastUrl?: string; resultImageUrl?: string; teamListImageUrl?: string;
  match?: { number: number; map: string; teamIds: string[] };
};
export type CompetitionLiveMatchResult = {
  id: string; stageId: string; label: string; date: string | null; playedOn?: string; dayNumber?: number;
  teamId?: string; detail: string; points?: number | null; finishPoints?: number | null;
};
export type CompetitionSeries = {
  id: string; stageId: string; teamIds: [string | null, string | null]; startsAt: string | null;
  bestOf: number | null; status: "scheduled" | "live" | "completed" | "reported";
  score: [number | null, number | null]; nextSeriesId: string | null;
  mapAdvantage?: [number, number]; allowDraw?: boolean; veto?: string[];
  destinations?: { outcome: "win" | "loss"; seriesId: string; slot: 0 | 1 }[];
  maps: { id: string; name: string; mode: string | null; score: [number | null, number | null]; winnerId: string | null;
    status?: "scheduled" | "live" | "completed"; sourceUrl: string;
    agentPicks?: { teamId: string; playerId: string; agent: string }[]; roundWinners?: string[] }[];
  sourceUrl: string;
};
export type Competition = {
  version: 1; id: string; game: GameId; format: CompetitionFormat; name: string;
  startsOn: string | null; endsOn: string | null; year?: number; legacyId?: string; supersededBy?: string;
  status: CompetitionStatus;
  organizer: string | null; venue: string | null; prizePool: string | null;
  overview?: string;
  region?: string;
  tier?: string;
  season?: string;
  showTeamFlags?: boolean;
  progressionFinalStageId?: string;
  championRush?: CompletedEsportsEvent["championRush"];
  smashChampionTeamId?: string;
  prizeBreakdown?: { team: string | null; individual: string | null; currency?: string; payouts?: CompetitionPrizePayout[]; awardCategories?: string[];
    inrReference?: { currency: string; rate: number; date: string } | null };
  podium?: CompetitionPodiumFinish[];
  sources: CompetitionSource[]; evidence: CompetitionEvidence[];
  teams: CompetitionTeam[]; stages: CompetitionStage[]; series: CompetitionSeries[];
  brMatches: { id: string; stageId: string; startsAt: string | null; playedOn?: string; dayNumber?: number; map: string; number?:number; expectedTeams?: number; sourceIds?: Record<string,string>; sourceUrl: string; results: { teamId: string; placement: number; eliminations: number; bonusPoints?: number; points: number | null }[] }[];
  liveMatchResults?: CompetitionLiveMatchResult[];
  standings: CompetitionStanding[];
  fixtures?: CompetitionFixture[];
  statistics?: { id: string; teamId: string; playerId: string; stageId: string; matchId: string | null; sourceUrl: string;
    metrics: Record<string, number | null>; editedMetrics?: string[] }[];
  matchStandings?: { id: string; stageId: string; map: string; sourceUrl: string; winnerTeamId?: string;
    rows: { teamId: string; scoreboardRank: number; placementPoints: number; eliminations: number; points: number }[] }[];
  teamStatistics?: { id: string; teamId: string; stageId: string; sourceUrl: string; metrics: Record<string, number | null> }[];
  metricOrder?: { player: string[]; team: string[] };
  liveUntil?: string | null;
  liveFeed?: { enabled: boolean; showLiveBadge?: boolean; completedUntil?: string | null };
  articleLinks?: EventArticleLink[];
  importReceipts?: { reference: string; sourceUrl: string; checkedAt: string; digest: string; matches: number }[];
  lifecycle?: {
    sourceState?: Exclude<CompetitionStatus, "unverified">; sourceUrl?: string; observedAt?: string; stageId?: string|null;
    editorStatus?: { status: CompetitionStatus; at: string };
    matchControl?: { id: string; state: "live" | "break" | "result-pending"; at: string };
    activeMatchId?: string|null; matchState?: "live" | "break" | "result-pending" | "completed" | null;
    phase?: "upcoming"|"ongoing"|"completed"|"cancelled"|"schedule-ended"; feedVisible?: boolean; matchLive?: boolean;
    closureReason?: string|null;windowStartsAt?:string|null;windowEndsAt?:string|null;
  };
  broadcasts?: { id:string; url:string; title:string; sourceUrl:string; stageId?:string|null; matchId?:string|null; language?:string; channelName?:string;
    startsAt?:string|null; airedOn?:string; feed?: "main"|"map"|"team-pov"; startSeconds?: number; kind:"channel"|"live"|"recording"|"trailer" }[];
  media?: { logoSrc?:string; bannerSrc?:string; bannerCardSrc?:string; bannerCredit?:string; logoVariants?:{light:string;dark:string}; teamLogos?:Record<string,string>; editorArtwork?:Record<string,StudioArtwork> };
  awards: CompetitionAward[];
  recordedScorecardCount?: number;
  coverage: "calendar" | "partial" | "complete"; missing: string[];
};
export type ImportedEventRecord = { id: string; game: GameId; revision: number; draft: Competition; published: boolean; checkedAt: string; shared?: boolean; publishedRevision?: number | null; statisticsDeferred?: boolean };
export type CompetitionHistory = { id: number; at: string; actor: string | null; action: string; note?: string };
export type CompetitionSummary = {
  id: string; game: GameId; name: string; startsOn: string | null; endsOn: string | null; coverage: Competition["coverage"];
  status: Competition["status"]; organizer: string | null; legacyId?: string | null;
  bannerSrc?: string | null; bannerCredit?: string | null; logoSrc?: string | null; shared?: boolean;
  published: boolean; checkedAt: string; matchCount: number;
  deletedAt?: Date | null; createdAt?: Date; updatedAt?: Date;
};
export type PublishedCompetition = { id: string; game: GameId; published: Competition; checkedAt: string; publishedAt: string; canonicalPath?: string; teamCount?: number; cardPodium?: EventCardFinish[] };
