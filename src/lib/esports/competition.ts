import type { GameId } from "./types";

export type CompetitionFormat = "battle-royale" | "tactical" | "codm";
export type CompetitionSource = { url: string; label: string; checkedAt: string };
export type CompetitionEvidence = { field: string; quote: string; sourceUrl: string };
export type CompetitionTeam = { id: string; name: string; sourceIds?: Record<string,string>; roster: { id: string; name: string; role: string }[] };
export type CompetitionStage = { id: string; name: string; format: string; rules: string[] };
export type CompetitionSeries = {
  id: string; stageId: string; teamIds: [string | null, string | null]; startsAt: string | null;
  bestOf: number | null; status: "scheduled" | "live" | "completed" | "reported";
  score: [number | null, number | null]; nextSeriesId: string | null;
  mapAdvantage?: [number, number]; allowDraw?: boolean;
  destinations?: { outcome: "win" | "loss"; seriesId: string; slot: 0 | 1 }[];
  maps: { id: string; name: string; mode: string | null; score: [number | null, number | null]; winnerId: string | null; status?: "scheduled" | "live" | "completed"; sourceUrl: string }[];
  sourceUrl: string;
};
export type Competition = {
  version: 1; id: string; game: GameId; format: CompetitionFormat; name: string;
  startsOn: string | null; endsOn: string | null; year?: 2026; legacyId?: string; supersededBy?: string;
  status: "unverified" | "upcoming" | "ongoing" | "completed" | "cancelled";
  organizer: string | null; venue: string | null; prizePool: string | null;
  sources: CompetitionSource[]; evidence: CompetitionEvidence[];
  teams: CompetitionTeam[]; stages: CompetitionStage[]; series: CompetitionSeries[];
  brMatches: { id: string; stageId: string; startsAt: string | null; map: string; expectedTeams?: number; sourceIds?: Record<string,string>; sourceUrl: string; results: { teamId: string; placement: number; eliminations: number; points: number | null }[] }[];
  standings: { stageId: string; throughMatch: number | null; sourceUrl: string; rows: { teamId: string; rank: number; played: number | null; points: number; wins: number | null; eliminations: number | null }[] }[];
  fixtures?: { id: string; stageId: string; startsAt: string | null; label: string; sourceUrl: string; broadcastUrl?: string; resultImageUrl?: string; teamListImageUrl?: string }[];
  statistics?: { id: string; teamId: string; playerId: string; stageId: string; matchId: string | null; sourceUrl: string; metrics: Record<string, number | null> }[];
  matchStandings?: { id: string; stageId: string; map: string; sourceUrl: string; rows: { teamId: string; scoreboardRank: number; placementPoints: number; eliminations: number; points: number }[] }[];
  teamStatistics?: { id: string; teamId: string; stageId: string; sourceUrl: string; metrics: Record<string, number | null> }[];
  liveUntil?: string | null;
  awards: { title: string; recipient: string; sourceUrl: string }[];
  coverage: "calendar" | "partial" | "complete"; missing: string[];
};
export type CompetitionRecord = { id: string; game: GameId; revision: number; draft: Competition; published: Competition | null; checkedAt: string; publishedAt: string | null; locked: boolean; managed: boolean; reason: string | null; counts?: { teams: number; matches: number; statistics: number } };
export type CompetitionHistory = { id: number; at: string; actor: string; action: string };
export type CompetitionProposal = { id: number; at: string; reason: string; document?: Competition };
export type PublishedCompetition = { id: string; game: GameId; published: Competition; checkedAt: string; publishedAt: string };
export type AutomationConfig = { enabled: boolean; games: GameId[]; slots: string[]; year: number; autoPublishCalendar: boolean; autoPublishResults: boolean; maxSearch: number; maxFetch: number; maxModel: number; maxDirect: number; maxUSD: number; minimumStableSeconds: number };
export type AutomationSource = { id: string; eventId: string | null; game: GameId; url: string; adapter: string; context: Record<string, unknown>; enabled: boolean; autoPublish: boolean; pollMinutes: number; nextCheck: string; lastChecked: string | null; state: string; error: string | null };
export type AutomationSnapshot = {
  config: AutomationConfig; records: CompetitionRecord[];
  jobs: { game: GameId; period: string; state: string; count: number; checkedAt: string | null; error: string | null }[];
  usage: { kind: string; calls: number; estimatedUSD: number; inputTokens: number; outputTokens: number }[];
  runs: { at: string; action: string; message: string }[];
  sources: AutomationSource[];
  worker: { checkedAt: string | null; nextScan: string; pending: number };
};
