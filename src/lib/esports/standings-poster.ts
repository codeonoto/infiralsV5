import type { BmsdTeam } from "./types";

export type PosterEventStatus = "ongoing" | "completed";
export type PosterSmash = { threshold?: number; championTeamId?: string; decidedAfterMatch?: number };

export function posterStandings<Team extends Pick<BmsdTeam, "id" | "rank" | "points">>(teams: readonly Team[], status: PosterEventStatus, smash?: PosterSmash) {
  const champion = smash?.championTeamId && teams.some(team => team.id === smash.championTeamId) ? smash.championTeamId : undefined;
  const ordered = [...teams].sort((a,b) => Number(b.id === champion) - Number(a.id === champion) || a.rank - b.rank);
  const threshold = smash?.threshold;
  const qualifies = (team: Team) => typeof threshold === "number" && Number.isFinite(threshold) && threshold > 0 && team.points >= threshold;
  const cutoffIndex = ordered.reduce((last,team,index) => qualifies(team) ? index : last, -1);
  return ordered.map((team,index) => {
    const rank = champion ? index + 1 : team.rank;
    return {
      team, rank,
      medalRank: status === "completed" && rank <= 3 ? rank : undefined,
      champion: team.id === champion,
      trophy: smash ? team.id === champion : status === "completed" && rank === 1,
      qualified: qualifies(team),
      smashCutoff: index === cutoffIndex,
    };
  });
}
