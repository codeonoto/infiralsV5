import type { Competition, CompetitionStage, CompetitionStanding } from "./competition";
import { validStandingsBadgeColor } from "./competition-validation.mjs";

export type StandingOutcome = { label:string; tone:"advance"|"second-chance"|"eliminated"; color?:string };

const outcomeColors: Record<StandingOutcome["tone"],string> = {
  advance:"#238653", "second-chance":"#a67822", eliminated:"#b83943",
};

export function standingOutcomeColor({tone,color}: Pick<StandingOutcome,"tone"|"color">) {
  return color && validStandingsBadgeColor(color) ? color : outcomeColors[tone];
}

type RouteBadge = NonNullable<CompetitionStage["advancement"]>[number]["standingsBadge"];

export function standingRouteBadge(configured: RouteBadge, destination: string): NonNullable<RouteBadge> {
  // Older published routes can omit the badge setting.
  return configured ?? (/\b(?:last|second)[\s-]+chance\b/i.test(destination) ? "second-chance" : "advance");
}

type RankedStanding = {rank:number;points:number};

export function standingsDividers(
  display: CompetitionStage["standingsDisplay"],
  rows: readonly RankedStanding[],
  visibleRows: readonly RankedStanding[] = rows,
) {
  const dividers = new Map<number,{label:string;context:string;color?:string}[]>();
  if (!display || display.mode !== "divisions") return dividers;
  for (const division of display.divisions ?? []) {
    if (!rows.some(row => row.rank === division.toRank)) continue;
    const lastVisible = visibleRows.findLast(row => row.rank >= division.fromRank && row.rank <= division.toRank);
    if (!lastVisible) continue;
    dividers.set(lastVisible.rank,[{
      label:division.label, context:division.fromRank === division.toRank ? `Rank ${division.fromRank}` : `Ranks ${division.fromRank}–${division.toRank}`,
      color:division.color,
    }]);
  }
  if (display.smash) {
    const {points,label,color} = display.smash;
    const firstBelow = rows.findIndex(row => row.points < points);
    const boundary = firstBelow < 0 ? rows.at(-1) : rows[firstBelow-1];
    const lastVisible = boundary && visibleRows.findLast(row => row.rank <= boundary.rank);
    if (lastVisible) dividers.set(lastVisible.rank,[...(dividers.get(lastVisible.rank) ?? []),{label,context:`${points.toLocaleString("en-IN")} pts`,color}]);
  }
  return dividers;
}

export function standingsContext(event: Competition, board: CompetitionStanding | undefined, daily: boolean) {
  const stage = event.stages.find(stage => stage.id === board?.stageId);
  const routes = stage?.advancement ?? [];
  const qualified = new Set(routes.flatMap(route => route.teamIds));
  const outcomes = new Map<string,StandingOutcome[]>();
  if (stage && (!daily || Boolean(stage.outcomesOn && board?.recordedOn && stage.outcomesOn <= board.recordedOn))) {
    const stages = new Map(event.stages.map(item => [item.id,item.name]));
    for (const route of routes) {
      const label = stages.get(route.targetStageId);
      if (!label) continue;
      const tone = standingRouteBadge(route.standingsBadge,label);
      if (tone === "hidden") continue;
      const badge = { label,tone,...(route.standingsBadgeColor && {color:route.standingsBadgeColor}) } satisfies StandingOutcome;
      for (const teamId of route.teamIds) {
        const badges = outcomes.get(teamId) ?? [];
        if (!badges.some(badge => badge.label === label)) outcomes.set(teamId,[...badges,badge]);
      }
    }
    for (const teamId of stage.eliminatedTeamIds ?? []) if (!qualified.has(teamId)) {
      outcomes.set(teamId,[{label:"Eliminated",tone:"eliminated",...(stage.eliminatedBadgeColor && {color:stage.eliminatedBadgeColor})}]);
    }
  }
  const matching = routes.filter(route => route.topRanked &&
    (route.scope === (board?.lobby ? "group" : "stage") ||
      (!route.scope && !board?.lobby && !stage?.scoring?.byGroup)));
  const cut = !daily && !board?.scorecardsOnly && matching.length === 1 ? matching[0].places : undefined;
  const previous = board?.recordedOn && !board.scorecardsOnly ? event.standings
    .filter(row => row !== board && row.stageId === board.stageId && row.lobby === board.lobby && !row.scorecardsOnly &&
      row.recordedOn && row.recordedOn < board.recordedOn! && row.throughMatch != null && board.throughMatch != null &&
      row.throughMatch < board.throughMatch)
    .sort((a,b) => b.recordedOn!.localeCompare(a.recordedOn!) || (b.throughMatch ?? 0)-(a.throughMatch ?? 0))[0] : undefined;
  return {qualified,outcomes,cut,previousRanks:new Map(previous?.rows.map(row => [row.teamId,row.rank]))};
}
