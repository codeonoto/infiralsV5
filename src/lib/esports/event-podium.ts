import {posterStandings} from "./standings-poster";
import type {CompletedEsportsEvent} from "./types";

/** A confirmed Smash champion wins even when another team has more points. */
export function eventPodiumRows(event:CompletedEsportsEvent){
  const rule=event.checkpoint.smashRule;
  const smash=rule?.enabled?rule:event.archive?.stages.at(-1)?.smash;
  return posterStandings(event.checkpoint.teams,event.status?"ongoing":"completed",smash?{
    threshold:smash.threshold??undefined,
    championTeamId:event.status?undefined:smash.championTeamId,
    decidedAfterMatch:smash.decidedAfterMatch,
  }:undefined);
}
