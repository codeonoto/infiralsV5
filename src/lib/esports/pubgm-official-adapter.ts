import type { BmsdCheckpoint, CompletedEsportsEvent, PubgmOfficialFeed } from "./types";

export interface OfficialPhase { id:string; name:string; start_date:string; end_date:string; schedules:{days:number;num:number;map:string;start_day:string}[] }
export interface OfficialRank { team_id:string; team:string; rank:number; kills:number; placement:number; extra_placement:number; total:number; wwcd:number; damage:number; avg_damage:number; avg_elims:number }

/** Match counts can be recovered from two published per-match averages, never the clock. */
export function reportedMatches(row:OfficialRank,maximum:number):number {
  const candidates=Array.from({length:maximum},(_,i)=>i+1).filter(n=>Math.abs(row.kills/n-row.avg_elims)<.006&&Math.abs(row.damage/n-row.avg_damage)<.006);
  if(candidates.length!==1)throw new Error("Ambiguous published match count");
  return candidates[0];
}

export function normalizeOfficialPmgo(record:CompletedEsportsEvent,phase:OfficialPhase,rows:OfficialRank[],teamIds:Record<string,string>,checkedAt:string):PubgmOfficialFeed {
  if(rows.length!==16||new Set(rows.map(r=>r.rank)).size!==16||new Set(rows.map(r=>r.team_id)).size!==16)throw new Error("Incomplete official standings");
  const teams=rows.map(row=>{
    const identity=record.archive!.teams.find(t=>t.id===teamIds[row.team_id]);
    const numbers=[row.rank,row.kills,row.placement,row.extra_placement??0,row.total,row.wwcd,row.damage];
    if(!identity||numbers.some(n=>!Number.isInteger(n)||n<0)||row.rank<1||row.rank>16||row.total!==row.kills+row.placement+(row.extra_placement??0))throw new Error("Invalid official standings row");
    const played=reportedMatches(row,phase.schedules.length);
    if(row.wwcd>played)throw new Error("Invalid official win count");
    return {id:identity.id,team:identity.name,code:identity.code,logoSrc:identity.logoSrc,logoBackground:identity.logoBackground,roster:identity.roster,rank:row.rank,played,wins:row.wwcd,placement:row.placement,eliminations:row.kills,points:row.total,bonusPoints:row.extra_placement??0,qualifiedThrough:"Direct qualifiers" as const};
  }).sort((a,b)=>a.rank-b.rank);
  if(new Set(teams.map(team=>team.played)).size!==1)throw new Error("Mixed official match snapshots");
  const date=[checkedAt.slice(0,10),phase.end_date.slice(0,10)].sort()[0];
  if(date<phase.start_date.slice(0,10))throw new Error("Results precede the stage");
  const day=Math.floor((Date.parse(date)-Date.parse(phase.start_date.slice(0,10)))/86400000)+1;
  const note="Published results only. This source does not confirm whether a match is live.";
  const checkpoint:BmsdCheckpoint={...record.checkpoint,id:"pmgo-2026-s2-official-"+phase.id,stage:phase.name,stageStartsOn:phase.start_date.slice(0,10),stageEndsOn:phase.end_date.slice(0,10),stageMatchCount:phase.schedules.length,date,day,standingsDay:day,standingsDate:date,completedMatches:Math.max(...teams.map(t=>t.played)),standingsAfter:Math.max(...teams.map(t=>t.played)),teams,matches:[],broadcasts:[],pastDays:[],qualificationStages:[],provider:{name:"Official PUBG MOBILE esports website",checkedAt,note},sources:[{label:"Official PUBG MOBILE event standings",url:"https://esports.pubgmobile.com/"}]};
  checkpoint.provider!.stageId=phase.id;
  return {state:"connected",checkedAt,lastImportedAt:checkedAt,message:note,checkpoint};
}
