import { esportsIsoDay } from "./date-time";
import type { EventArchiveData, EventArchiveMatch, EventRosterMember } from "./types";

export function orderEventRoster(players:EventRosterMember[]) {
  return [...players].sort((a,b)=>Number(a.isStaff)-Number(b.isStaff)||Number(b.isIgl)-Number(a.isIgl)||a.name.localeCompare(b.name,"en",{sensitivity:"base",numeric:true}));
}

export interface ArchiveFilters { stageId: string; day: string; map: string; group: string; teamId: string; query: string; role: string }
export const initialArchiveFilters = (archive: EventArchiveData): ArchiveFilters => ({ stageId: archive.stages.at(-1)?.id ?? "all", day:"all", map:"all", group:"all", teamId:"all", query:"", role:"all" });
export const archiveMatchDay = (match: EventArchiveMatch) => esportsIsoDay(match.startsAt);
export function selectArchiveMatches(archive: EventArchiveData, filters: ArchiveFilters) {
  return archive.matches.filter(match => (filters.stageId === "all" || match.stageId === filters.stageId) && (filters.day === "all" || archiveMatchDay(match) === filters.day) && (filters.map === "all" || match.map === filters.map) && (filters.group === "all" || match.group === filters.group) && (filters.teamId === "all" || match.results.some(result=>result.teamId===filters.teamId)));
}
export function archiveStandings(archive: EventArchiveData, matches: EventArchiveMatch[], filters?:ArchiveFilters) {
  const scores = new Map<string,{teamId:string;played:number;wins:number;finish:number;position:number;bonus:number;total:number|null;lastRank:number;placementSum:number|null}>();
  const baselines=archive.stages.filter(stage=>stage.baseline&&(!filters||filters.stageId==="all"||filters.stageId===stage.id)&&(!filters||filters.day==="all"&&filters.map==="all"&&filters.group==="all"));
  for(const stage of baselines)for(const row of stage.baseline!.rows){const score=scores.get(row.teamId)??{teamId:row.teamId,played:0,wins:0,finish:0,position:0,bonus:0,total:0,lastRank:17,placementSum:null};score.played+=row.played;score.wins+=row.wins;score.finish+=row.eliminations;score.position+=row.placement;score.bonus+=row.bonus;score.total=(score.total??0)+row.eliminations+row.placement+row.bonus;score.placementSum=null;scores.set(row.teamId,score);}
  for (const match of [...matches].filter(m=>!baselines.some(s=>s.id===m.stageId&&m.number<=s.baseline!.throughMatch)).sort((a,b)=>a.overallNumber-b.overallNumber)) for(const row of match.results) {
    const score=scores.get(row.teamId)??{teamId:row.teamId,played:0,wins:0,finish:0,position:0,bonus:0,total:0,lastRank:17,placementSum:0};
    score.played++; score.wins+=Number(row.rank===1); score.finish+=row.finish; score.position+=row.position; score.bonus+=row.bonus??0;
    score.total=score.total===null||row.total===null?null:score.total+row.total;
    score.lastRank=row.rank; if(score.placementSum!==null)score.placementSum+=row.rank; scores.set(row.teamId,score);
  }
  return [...scores.values()].sort((a,b)=>(b.total??-1)-(a.total??-1)||b.position-a.position||b.wins-a.wins||b.finish-a.finish||a.lastRank-b.lastRank).map((row,index)=>({...row,rank:row.total===null?null:index+1,team:archive.teams.find(team=>team.id===row.teamId)!}));
}
export function archivePlayerStats(archive: EventArchiveData, matches: EventArchiveMatch[], filters: ArchiveFilters) {
  const ids=new Set(matches.map(match=>match.id));
  const detailed=archive.players.map(player=>{
    const played=player.matches.filter(match=>ids.has(match.matchId));
    const finish=played.reduce((sum,match)=>sum+match.finish,0);
    const teamFinish=matches.reduce((sum,match)=>sum+(match.results.find(row=>row.teamId===player.teamId)?.finish??0),0);
    return {...player,contribution:teamFinish?100*finish/teamFinish:null,played:played.length,finish,average:played.length?finish/played.length:0,max:Math.max(0,...played.map(match=>match.finish)),zero:played.filter(match=>match.finish===0).length,fivePlus:played.filter(match=>match.finish>=5).length,team:archive.teams.find(team=>team.id===player.teamId)!};
  }).filter(player=>player.played>0);
  const totals=archive.playerTotals;
  const aggregate=totals&&(filters.stageId==="all"||filters.stageId===totals.stageId)&&filters.day==="all"&&filters.map==="all"&&filters.group==="all"&&!archive.players.some(player=>player.matches.some(row=>archive.matches.some(match=>match.id===row.matchId&&match.stageId===totals.stageId)))?totals.rows.map(row=>{
    const team=archive.teams.find(team=>team.id===row.teamId)!;
    const member=team.roster.find(player=>player.id===row.id);
    const teamFinish=totals.rows.filter(player=>player.teamId===row.teamId).reduce((sum,player)=>sum+player.finish,0);
    return {...row,role:member?.role??"Player",matches:[],team,contribution:totals.complete&&teamFinish?100*row.finish/teamFinish:null,average:row.played?row.finish/row.played:0,max:row.max??null,zero:row.zero??null,fivePlus:row.fivePlus??null};
  }):[];
  return [...detailed.filter(row=>!aggregate.some(total=>total.id===row.id)),...aggregate]
    .sort((a,b)=>b.finish-a.finish||b.average-a.average||a.name.localeCompare(b.name))
    .map((player,index)=>({...player,rank:index+1}))
    .filter(player=>(filters.teamId==="all"||player.teamId===filters.teamId)&&(filters.role==="all"||player.role===filters.role)&&`${player.name} ${player.team.name} ${player.team.code}`.toLowerCase().includes(filters.query.toLowerCase()));
}

/** Stable IDs let future API records accept explicit admin overrides without replacing unrelated provider fields. */
export type EventArchiveOverrides = { [K in "teams"|"stages"|"matches"|"players"|"teamPrizes"]?: ({id:string}&Partial<EventArchiveData[K][number]>)[] };
export function resolveEventArchive(base: EventArchiveData, overrides: EventArchiveOverrides = {}): EventArchiveData {
  const result={...base};
  for(const key of ["teams","stages","matches","players","teamPrizes"] as const) {
    const edits=overrides[key]??[];
    if(new Set(edits.map(row=>row.id)).size!==edits.length||edits.some(row=>!base[key].some(record=>record.id===row.id))) throw new Error("Invalid archive override identity");
    Object.assign(result,{[key]:base[key].map(record=>({...record,...edits.find(row=>row.id===record.id)}))});
  }
  const teamIds=new Set(result.teams.map(team=>team.id)),stageIds=new Set(result.stages.map(stage=>stage.id)),matchIds=new Set(result.matches.map(match=>match.id));
  if(teamIds.size!==result.teams.length||stageIds.size!==result.stages.length||matchIds.size!==result.matches.length) throw new Error("Duplicate archive identity");
  const count=(v:number)=>Number.isInteger(v)&&v>=0;
  for(const team of result.teams) if(!team.name.trim()||!team.code.trim()||!team.logoSrc||new Set(team.roster.map(player=>player.id)).size!==team.roster.length||team.roster.some(player=>!player.name.trim()||!player.role.trim())) throw new Error("Invalid event roster");
  for(const match of result.matches) {
    if(!stageIds.has(match.stageId)||!Number.isFinite(Date.parse(match.startsAt))||new Set(match.results.map(row=>row.teamId)).size!==match.results.length) throw new Error("Invalid archive match");
    for(const row of match.results) if(!teamIds.has(row.teamId)||!Number.isInteger(row.rank)||row.rank<1||row.rank>(result.lobbySize??16)||![row.finish,row.position,row.bonus??0].every(count)||(row.total!==null&&(!count(row.total)||row.total!==row.finish+row.position+(row.bonus??0)))) throw new Error("Invalid archive score");
  }
  for(const player of result.players) if(!teamIds.has(player.teamId)||!player.name.trim()||player.matches.some(match=>!matchIds.has(match.matchId)||!count(match.finish))) throw new Error("Invalid archive player stats");
  for(const prize of result.teamPrizes) if(!teamIds.has(prize.teamId)||!count(prize.prizeInr)) throw new Error("Invalid archive prize");
  return result;
}
