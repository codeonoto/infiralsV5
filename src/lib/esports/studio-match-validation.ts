import type { StudioDocument,StudioMatch } from "./studio-model";
import { studioMatchDay } from "./studio-day-schedule";
export function dailyMatchNumber(d:StudioDocument,m:StudioMatch):number {
  return m.dayMatchNumber??d.matches.filter(other=>other.stageId===m.stageId&&other.date===m.date).toSorted((a,b)=>a.number-b.number).findIndex(other=>other.id===m.id)+1;
}
export function stageMatchKey(d:StudioDocument,m:StudioMatch):string {
  return d.event.game==="ffmax"?`${m.stageId}:${m.group}:${m.date}:${m.number}`:`${m.stageId}:${m.number}`;
}
export function dailyMatchKey(d:StudioDocument,m:StudioMatch):string {
  return `${m.stageId}:${studioMatchDay(d,m)}:${dailyMatchNumber(d,m)}`;
}
export function matchResultErrors(m:StudioMatch):string[]{
  const errors:string[]=[],ranks=m.results.flatMap(r=>r.rank===null?[]:[r.rank]);
  if(m.results.length>m.expectedTeams)errors.push("The match has more teams than its lobby size.");
  if(new Set(ranks).size!==ranks.length)errors.push("Each placement can be used by only one team.");
  if(ranks.some(rank=>!Number.isInteger(rank)||rank<1||rank>m.expectedTeams))errors.push(`Placement must be between 1 and ${m.expectedTeams}.`);
  if(m.results.some(r=>r.eliminations!==null&&(!Number.isInteger(r.eliminations)||r.eliminations<0||r.eliminations>200)||!Number.isInteger(r.bonus)||r.bonus<0||r.bonus>1000))errors.push("Enter valid eliminations and bonus points.");
  return errors;
}
