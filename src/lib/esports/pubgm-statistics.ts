import type { CompletedEsportsEvent } from "./types";

export function pubgmFinalTeamStatistics(event:CompletedEsportsEvent) {
  return event.checkpoint.teams.map(team=>({
    id:team.id,name:team.team,teamId:team.id,rank:team.rank,played:team.played,
    wins:team.wins,finish:team.eliminations,position:team.placement,bonus:team.bonusPoints??0,
    total:team.points,average:team.played?team.eliminations/team.played:0,
    winRate:team.played?100*team.wins/team.played:0,
  }));
}

export function pubgmFinalPlayerStatistics(event:CompletedEsportsEvent) {
  const archive=event.archive;
  if(!archive?.playerTotals||archive.playerTotals.stageId!==(event.checkpoint.provider?.stageId??`${event.id}-grand-finals`))return [];
  return archive.playerTotals.rows.map(player=>{
    const team=archive.teams.find(team=>team.id===player.teamId)!;
    const final=event.checkpoint.teams.find(team=>team.id===player.teamId)!;
    const member=team.roster.find(member=>member.id===player.id);
    return {...player,role:member?.isIgl?"IGL":member?.role??"Player",team,
      average:player.played?player.finish/player.played:0,
      contribution:final?.eliminations?100*player.finish/final.eliminations:null};
  });
}
