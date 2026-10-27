import type { EventArchiveStage } from "./types";
import type { StudioDocument, StudioMatch } from "./studio-model";
import { validIsoDay } from "./studio-calendar";

/** Applied to the working draft only; section Cancel/Undo can restore it. */
export function deleteStudioStage(d:StudioDocument,id:string) {
  const archive=d.event.archive!;
  if(!archive.stages.some(stage=>stage.id===id))throw Error("Stage not found.");
  if(archive.stages.length<2)throw Error("Keep at least one stage in the event.");
  const removedMatches=new Set(d.matches.filter(match=>match.stageId===id).map(match=>match.id));
  archive.stages=archive.stages.filter(stage=>stage.id!==id);
  for(const stage of archive.stages)stage.advancement=stage.advancement?.filter(route=>route.targetStageId!==id);
  d.matches=d.matches.filter(match=>match.stageId!==id);
  archive.matches=archive.matches.filter(match=>match.stageId!==id);
  archive.players=archive.players.map(player=>({...player,matches:player.matches.filter(match=>!removedMatches.has(match.matchId))}));
  archive.finalsRoutes=archive.finalsRoutes?.filter(route=>route.stageId!==id);
  if(archive.playerTotals?.stageId===id)delete archive.playerTotals;
  d.event.checkpoint.broadcasts=d.event.checkpoint.broadcasts.filter(broadcast=>broadcast.stageId!==id);
  if(d.stageId===id)d.stageId=archive.stages[0].id;
  if(d.liveFeed?.stageId===id)d.liveFeed={...d.liveFeed,enabled:false,showLiveBadge:false,stageId:d.stageId};
  if(!d.matches.some(match=>match.status==="live"))d.liveUntil=null;
}

export function stageEntrants(d: StudioDocument, stage: EventArchiveStage): string[] {
  return stage.teamIds ?? [...new Set([
    ...stage.groups.flatMap(g => g.teamIds),
    ...d.matches.filter(m => m.stageId === stage.id).flatMap(m => m.results.map(r => r.teamId)),
  ])];
}

export function stageDays(d: StudioDocument, stage: EventArchiveStage) {
  if (stage.days?.length) return stage.days;
  const count = Math.max(1, Math.min(366, Math.round((Date.parse(stage.endsOn) - Date.parse(stage.startsOn)) / 86400000) + 1));
  return Array.from({ length: count }, (_, i) => ({ day: i + 1, date: new Date(Date.parse(stage.startsOn) + i * 86400000).toISOString().slice(0, 10), matches: Math.max(6, ...d.matches.filter(m => m.stageId === stage.id && m.date === new Date(Date.parse(stage.startsOn) + i * 86400000).toISOString().slice(0, 10)).map(m => m.dayMatchNumber ?? 0)) }));
}

export function stageLobbies(stage: EventArchiveStage) {
  if (stage.lobbies?.length) return stage.lobbies;
  if (stage.groups.length) return stage.groups.map((g, i) => ({ id: `group-${i}`, name: g.name, groupNames: [g.name] }));
  return [{ id: "all", name: "Stage lobby", groupNames: [] as string[] }];
}

/** Older archives store AB/AC/BC as overlapping match pools. Split their
 * membership intersections into groups, retaining those pools as lobbies. */
export function configureStudioStage(d:StudioDocument,input:EventArchiveStage):EventArchiveStage {
  const stage=structuredClone(input);
  const merged=new Map<string,string[]>();
  for(const g of stage.groups)merged.set(g.name,[...new Set([...(merged.get(g.name)??[]),...g.teamIds])]);
  stage.groups=[...merged].map(([name,teamIds])=>({name,teamIds}));
  const pools=structuredClone(stage.groups),ids=stageEntrants(d,stage);
  if(new Set(pools.flatMap(g=>g.teamIds)).size<pools.flatMap(g=>g.teamIds).length){
    const partitions=new Map<string,string[]>();
    for(const id of ids){const signature=pools.flatMap((g,i)=>g.teamIds.includes(id)?[i]:[]).join(",");if(signature)partitions.set(signature,[...(partitions.get(signature)??[]),id]);}
    stage.groups=[...partitions].map(([signature,teamIds],i)=>{
      const selected=signature.split(",").map(Number).map(i=>pools[i]);
      const common=[...selected[0].name.matchAll(/Group\s+([A-Z0-9]+)/gi)].map(m=>m[1]).find(token=>selected.every(g=>new RegExp(`Group\\s+${token}(?:\\b|$)`,"i").test(g.name)));
      return {name:common?`Group ${common}`:`Pool ${i+1}`,teamIds};
    });
    stage.lobbies=pools.map((pool,i)=>({id:`pool-${i}`,name:pool.name,groupNames:stage.groups.filter(g=>g.teamIds.every(id=>pool.teamIds.includes(id))).map(g=>g.name)}));
  }
  stage.teamIds=ids;stage.teamCount=ids.length;stage.lobbySize??=16;
  const incoming=new Set(d.event.archive!.stages.flatMap(s=>(s.advancement??[]).filter(r=>r.targetStageId===stage.id).flatMap(r=>r.teamIds)));
  stage.directTeamIds??=ids.filter(id=>!incoming.has(id));
  stage.days??=stageDays(d,stage);stage.matchCount=stage.days.reduce((n,day)=>n+day.matches,0);stage.lobbies??=stageLobbies(stage);
  return stage;
}

export function applyStudioStage(d:StudioDocument,stage:EventArchiveStage){
  stage=structuredClone(stage);
  for(const target of d.event.archive!.stages){
    if(!target.teamIds)continue;
    const incoming=new Set(d.event.archive!.stages.flatMap(s=>(s.advancement??[]).filter(r=>r.targetStageId===target.id).flatMap(r=>r.teamIds)));
    target.directTeamIds??=target.teamIds.filter(id=>!incoming.has(id));
  }
  const index=d.event.archive!.stages.findIndex(s=>s.id===stage.id);
  if(index<0)d.event.archive!.stages.push(stage);else d.event.archive!.stages[index]=stage;
  for(const target of d.event.archive!.stages){
    if(!target.teamIds)continue;
    const previous=target.teamIds,incoming=d.event.archive!.stages.flatMap(s=>(s.advancement??[]).filter(r=>r.targetStageId===target.id).flatMap(r=>r.teamIds));
    target.teamIds=[...new Set([...(target.directTeamIds??previous),...incoming])];target.teamCount=target.teamIds.length;
    if(target.groups.length===1&&target.groups[0].teamIds.length===previous.length&&previous.every(id=>target.groups[0].teamIds.includes(id)))target.groups[0].teamIds=[...target.teamIds];
  }
  for(const m of d.matches.filter(m=>m.stageId===stage.id)){
    const day=stage.days?.find(day=>day.date===m.date);
    if(day){m.day??=day.day;m.dayMatchNumber??=m.number-(stageMatchNumber(stage,day.day,1)-1);}
    const lobby=stage.lobbies?.find(l=>m.lobbyId?l.id===m.lobbyId:l.name===m.group);
    if(lobby){m.lobbyId=lobby.id;m.group=lobby.name;}
  }
  d.stageId=stage.id;
}

export function lobbyEntrants(d: StudioDocument, stage: EventArchiveStage, lobbyId?: string) {
  const lobby = stageLobbies(stage).find(l => l.id === lobbyId || l.name === lobbyId);
  return lobby?.groupNames.length ? [...new Set(stage.groups.filter(g => lobby.groupNames.includes(g.name)).flatMap(g => g.teamIds))] : stageEntrants(d, stage);
}

export function stageMatchNumber(stage: EventArchiveStage, day: number, daily: number) {
  return (stage.days ?? []).filter(d => d.day < day).reduce((n, d) => n + d.matches, 0) + daily;
}

export function matchStageErrors(d: StudioDocument, m: StudioMatch) {
  const stage = d.event.archive!.stages.find(s => s.id === m.stageId);
  if (!stage) return ["Select a registered stage."];
  if (!stage.teamIds && !stage.days) return [];
  const errors: string[] = [];
  if (m.date < stage.startsOn || m.date > stage.endsOn) errors.push("Choose a date within this stage.");
  if (stage.days?.length) {
    const day = stage.days.find(day => day.day === m.day);
    if (!day || day.date !== m.date || !m.dayMatchNumber || m.dayMatchNumber > day.matches || m.number !== stageMatchNumber(stage, m.day!, m.dayMatchNumber!)) errors.push("Choose a configured stage day and match slot.");
  }
  if (stage.teamIds) {
    const lobby = stageLobbies(stage).find(l => l.id === m.lobbyId || l.name === m.group);
    const ids = lobbyEntrants(d, stage, lobby?.id);
    if (!lobby || m.results.some(r => !ids.includes(r.teamId))) errors.push("Match teams must belong to the selected stage lobby.");
    const expected = lobby?.groupNames.length ? ids.length : stage.lobbySize ?? Math.min(16, ids.length);
    if (m.expectedTeams !== expected) errors.push("Lobby size must match the stage setup.");
    if (["live","completed"].includes(m.status) && m.results.length !== expected) errors.push("Record every team in the configured stage lobby.");
  }
  return errors;
}

export function stagePlanErrors(d: StudioDocument, stage: EventArchiveStage): string[] {
  if (!stage.teamIds && !stage.days && !stage.lobbies && !stage.baseline) return [];
  const errors: string[] = [], teams = new Set(d.event.archive!.teams.map(t => t.id));
  const distinct = (ids: string[]) => new Set(ids).size === ids.length && ids.every(id => teams.has(id));
  if (stage.startsOn < d.event.startsOn || stage.endsOn > d.event.endsOn) errors.push("Stage dates must be within the event.");
  if (stage.teamIds && (!distinct(stage.teamIds) || stage.teamCount !== stage.teamIds.length)) errors.push("Stage entrants must be distinct registered teams and match the stage team count.");
  if(stage.directTeamIds&&(!distinct(stage.directTeamIds)||stage.directTeamIds.some(id=>!stage.teamIds?.includes(id))))errors.push("Direct entrants must be registered teams in this stage.");
  const entrants = new Set(stageEntrants(d, stage));
  const advancing=(stage.advancement??[]).flatMap(r=>r.teamIds);
  if(new Set(advancing).size!==advancing.length)errors.push("A confirmed team can take only one route out of a stage.");
  const incoming=d.event.archive!.stages.flatMap(s=>(s.advancement??[]).filter(r=>r.targetStageId===stage.id).flatMap(r=>r.teamIds));
  if(new Set(incoming).size!==incoming.length)errors.push("A team cannot qualify into the same stage through multiple routes.");
  if (new Set(stage.groups.map(g => g.name.toLowerCase())).size !== stage.groups.length || stage.groups.some(g => !g.name.trim() || !distinct(g.teamIds) || g.teamIds.some(id => !entrants.has(id)))) errors.push("Groups need distinct names and registered stage entrants.");
  if (new Set(stage.groups.flatMap(g => g.teamIds)).size !== stage.groups.flatMap(g => g.teamIds).length) errors.push("Assign each stage team to only one group.");
  if (stage.lobbySize !== undefined && (!Number.isInteger(stage.lobbySize) || stage.lobbySize < 2 || stage.lobbySize > 16)) errors.push("Stage lobby size must be between 2 and 16.");
  if (stage.days) {
    if (!stage.days.length || stage.days.length > 366 || new Set(stage.days.map(day => day.date)).size !== stage.days.length || stage.days.some((day, i) => day.day !== i + 1 || !validIsoDay(day.date) || day.date < stage.startsOn || day.date > stage.endsOn || i > 0 && day.date <= stage.days![i-1].date || !Number.isInteger(day.matches) || day.matches < 1 || day.matches > 100)) errors.push("Configure ordered matchdays with distinct stage dates and positive match limits.");
    if (stage.matchCount !== stage.days.reduce((n, day) => n + day.matches, 0)) errors.push("Scheduled matches must equal the configured day slots.");
  }
  if (stage.lobbies) {
    if (new Set(stage.lobbies.map(l => l.id)).size !== stage.lobbies.length || new Set(stage.lobbies.map(l => l.name)).size !== stage.lobbies.length) errors.push("Lobby IDs and names must be unique.");
    for (const lobby of stage.lobbies) {
      const ids = lobbyEntrants(d, stage, lobby.id);
      if (!lobby.name.trim() || new Set(lobby.groupNames).size !== lobby.groupNames.length || lobby.groupNames.some(name => !stage.groups.some(g => g.name === name)) || ids.length < 2 || lobby.groupNames.length && ids.length > 16) errors.push("Each playable lobby must contain 2–16 teams from its selected groups.");
    }
  }
  if (stage.smash) {
    const s = stage.smash, day = stage.days?.find(day => day.day === s.day);
    if(s.championTeamId&&(!entrants.has(s.championTeamId)||!Number.isInteger(s.decidedAfterMatch)||s.decidedAfterMatch!<1||s.decidedAfterMatch!>(stage.matchCount??0)||s.threshold===null))errors.push("Select a stage entrant and the deciding match for a confirmed Smash winner.");
    if(s.decidedAfterMatch!==undefined&&!s.championTeamId)errors.push("Select the confirmed Smash winner for the deciding match.");
    if (!day || !Number.isInteger(s.minMatches) || !Number.isInteger(s.maxMatches) || s.minMatches < 1 || s.maxMatches > 100 || s.minMatches > s.maxMatches || day.matches !== s.maxMatches || s.threshold !== null && (!Number.isInteger(s.threshold) || s.threshold < 1)) errors.push("Smash needs a configured day, 1–100 matches and a positive threshold when confirmed.");
  }
  for (const route of stage.advancement ?? []) {
    const target = d.event.archive!.stages.find(s => s.id === route.targetStageId);
    if (!target || target.id === stage.id || !route.label.trim() || !Number.isInteger(route.places) || route.places < 1 || route.teamIds.length > route.places || !distinct(route.teamIds) || route.teamIds.some(id => !entrants.has(id))) errors.push("Qualification routes need a different target stage, places and eligible source teams.");
    if(target&&(target.startsOn<stage.startsOn||target.endsOn<stage.endsOn))errors.push("Qualification routes must advance to a stage later in the event.");
    if (target?.teamIds && route.teamIds.some(id => !target.teamIds!.includes(id))) errors.push("Add qualified teams to the destination stage entrants.");
  }
  if (stage.baseline) {
    const b = stage.baseline;
    if (!Number.isInteger(b.throughMatch) || b.throughMatch < 1 || b.throughMatch>(stage.matchCount??1000) || !/^https:\/\//.test(b.sourceUrl) || !Number.isFinite(Date.parse(b.checkedAt)) || !b.rows.length || !distinct(b.rows.map(r => r.teamId)) || b.rows.some(r => !entrants.has(r.teamId) || [r.played,r.wins,r.placement,r.eliminations,r.bonus].some(n => !Number.isInteger(n) || n < 0) || r.wins > r.played || r.played > b.throughMatch)) errors.push("Check baseline source, match checkpoint and registered team totals.");
  }
  return [...new Set(errors)];
}

export function stageGraphErrors(d: StudioDocument) {
  const stages = d.event.archive!.stages, visiting = new Set<string>(), visited = new Set<string>();
  function visit(id: string): boolean {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const route of stages.find(s => s.id === id)?.advancement ?? []) if (visit(route.targetStageId)) return true;
    visiting.delete(id); visited.add(id); return false;
  }
  return stages.some(s => visit(s.id)) ? ["Qualification routes cannot form a cycle."] : [];
}
