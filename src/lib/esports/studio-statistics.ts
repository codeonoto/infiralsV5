import type { CompletedEsportsEvent } from "./types";
import type { StudioDocument } from "./studio-model";
import { projectStudioEvent } from "./studio-model";
import type { StudioTeamSource } from "./studio-team-import";

export type StudioStatistics={teams:{id:string;name:string;code:string;countryCode?:string;played:number;wins:number;eliminations:number;points:number;events:number}[];players:{id:string;name:string;team:string;played:number;eliminations:number;events:number}[]};

export function statisticsSource(event:CompletedEsportsEvent):StudioTeamSource {
  const a=event.archive!,teamStats:NonNullable<StudioTeamSource["statistics"]>["teams"]=[];
  for(const team of a.teams){
    let played=0,wins=0,eliminations=0,points=0;
    for(const stage of a.stages){
      const base=stage.baseline?.rows.find(r=>r.teamId===team.id);
      if(base){played+=base.played;wins+=base.wins;eliminations+=base.eliminations;points+=base.placement+base.eliminations+base.bonus;}
      for(const m of a.matches.filter(m=>m.stageId===stage.id&&(!stage.baseline||m.number>stage.baseline.throughMatch))){const row=m.results.find(r=>r.teamId===team.id);if(row){played++;wins+=Number(row.rank===1);eliminations+=row.finish;points+=row.total??0;}}
    }
    if(played)teamStats.push({teamId:team.id,played,wins,eliminations,points});
  }
  const players=a.players.map(p=>({playerId:p.id,teamId:p.teamId,name:p.name,played:new Set(p.matches.map(m=>m.matchId)).size,eliminations:p.matches.reduce((n,m)=>n+m.finish,0)}));
  for(const p of a.playerTotals?.rows??[]){
    const known=a.players.find(row=>row.id===p.id),stageIds=new Set(a.matches.filter(m=>m.stageId===a.playerTotals!.stageId).map(m=>m.id));
    if(known?.matches.some(m=>stageIds.has(m.matchId)))continue;
    const existing=players.find(row=>row.playerId===p.id);if(existing){existing.played+=p.played;existing.eliminations+=p.finish;}else players.push({playerId:p.id,teamId:p.teamId,name:p.name,played:p.played,eliminations:p.finish});
  }
  return {id:event.id,name:event.name,game:event.game,endsOn:event.endsOn,teams:a.teams,statistics:{teams:teamStats,players}};
}

/** Event ID wins over seed copies. Entity links are explicit, never fuzzy names. */
export function studioGlobalStatistics(documents:StudioDocument[],sources:StudioTeamSource[],game:string):StudioStatistics {
  const events=new Map(sources.filter(s=>s.game===game).map(s=>[s.id,s]));
  for(const d of documents.filter(d=>d.event.game===game)){const source=statisticsSource(projectStudioEvent(d,new Date().toISOString())),previous=events.get(d.event.id);if(!source.statistics!.players.length&&previous?.statistics?.players.length&&source.statistics!.teams.length===previous.statistics.teams.length&&source.statistics!.teams.every(t=>{const old=previous.statistics!.teams.find(r=>r.teamId===t.teamId);return old?.played===t.played&&old.eliminations===t.eliminations;}))source.statistics!.players=previous.statistics.players;events.set(d.event.id,source);}
  const teams=new Map<string,StudioStatistics["teams"][number]>(),players=new Map<string,StudioStatistics["players"][number]>();
  const teamEvents=new Set<string>(),playerEvents=new Set<string>();
  for(const source of events.values()){
    for(const r of source.statistics?.teams??[]){const t=source.teams.find(t=>t.id===r.teamId);if(!t)continue;const id=t.entityId??t.id,row=teams.get(id)??{id,name:t.name,code:t.code,countryCode:t.countryCode,played:0,wins:0,eliminations:0,points:0,events:0};row.name=t.name;row.code=t.code;row.countryCode=t.countryCode??row.countryCode;row.played+=r.played;row.wins+=r.wins;row.eliminations+=r.eliminations;row.points+=r.points;const key=source.id+":"+id;if(!teamEvents.has(key)){row.events++;teamEvents.add(key);}teams.set(id,row);}
    for(const r of source.statistics?.players??[]){const t=source.teams.find(t=>t.id===r.teamId),p=t?.roster.find(p=>p.id===r.playerId);if(p?.isStaff)continue;const id=p?.entityId??r.playerId,row=players.get(id)??{id,name:r.name,team:t?.name??"",played:0,eliminations:0,events:0};row.name=r.name;row.played+=r.played;row.eliminations+=r.eliminations;const key=source.id+":"+id;if(!playerEvents.has(key)){row.events++;playerEvents.add(key);}players.set(id,row);}
  }
  return {teams:[...teams.values()].sort((a,b)=>b.points-a.points),players:[...players.values()].sort((a,b)=>b.eliminations-a.eliminations)};
}
