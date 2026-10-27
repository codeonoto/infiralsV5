import type { StudioDocument,StudioMatch } from "./studio-model";
import { validIsoDay } from "./studio-calendar";
import { stageMatchKey,dailyMatchKey,matchResultErrors } from "./studio-match-validation";
import { matchStageErrors } from "./studio-stage-plan";
export type StudioStage=NonNullable<StudioDocument["event"]["archive"]>["stages"][number];
export function validateStudioMatch(d:StudioDocument,m:StudioMatch):string[]{
  const errors:string[]=[];
  errors.push(...matchStageErrors(d,m));
  if(!m.map.trim()||m.map.length>80)errors.push("Choose the map.");
  if(!validIsoDay(m.date)||m.date<d.event.startsOn||m.date>d.event.endsOn)errors.push("Choose a date within the event.");
  if(!Number.isInteger(m.number)||m.number<1||m.number>1000||!Number.isInteger(m.day)||m.day!<1||m.day!>366||!Number.isInteger(m.dayMatchNumber)||m.dayMatchNumber!<1||m.dayMatchNumber!>1000)errors.push("Enter valid match and day numbers.");
  if(!Number.isInteger(m.expectedTeams)||m.expectedTeams<2||m.expectedTeams>16)errors.push("Choose a lobby size from 2 to 16.");
  if(d.matches.some(other=>other.id!==m.id&&stageMatchKey(d,other)===stageMatchKey(d,m)))errors.push("That match number is already used in this stage.");
  if(d.matches.some(other=>other.id!==m.id&&dailyMatchKey(d,other)===dailyMatchKey(d,m)))errors.push("That match number is already used in this stage's event day.");
  errors.push(...matchResultErrors(m));
  if(m.status==="completed"){
    const valid=m.results.length===m.expectedTeams&&m.results.every(r=>r.rank!==null&&Number.isInteger(r.rank)&&r.rank>=1&&r.rank<=m.expectedTeams&&r.eliminations!==null&&Number.isInteger(r.eliminations)&&r.eliminations>=0&&r.eliminations<=200&&Number.isInteger(r.bonus)&&r.bonus>=0&&r.bonus<=1000)&&new Set(m.results.map(r=>r.rank)).size===m.results.length;
    if(!valid)errors.push("Complete each team's placement and eliminations before marking the match completed.");
  }
  return errors;
}
export function applyStudioMatch(d:StudioDocument,m:StudioMatch){
  const index=d.matches.findIndex(other=>other.id===m.id);
  if(index<0)d.matches.push(structuredClone(m));else d.matches[index]=structuredClone(m);
  // A date has one event-day label, even when several matches share it.
  d.matches.filter(other=>other.stageId===m.stageId&&other.date===m.date).forEach(other=>{other.day=m.day;});
  if(m.status!=="live"&&!d.matches.some(other=>other.status==="live"))d.liveUntil=null;
  reconcileStageBaseline(d,m.stageId);
}
export function reconcileStageBaseline(d:StudioDocument,stageId:string){
  const stage=d.event.archive!.stages.find(s=>s.id===stageId),baseline=stage?.baseline;
  if(baseline&&Array.from({length:baseline.throughMatch},(_,i)=>i+1).every(number=>d.matches.some(m=>m.stageId===stageId&&m.number===number&&m.status==="completed"&&m.results.length===m.expectedTeams&&m.results.every(r=>r.rank!==null&&r.eliminations!==null))))delete stage!.baseline;
}
export function validateStudioStage(stage:StudioStage):string[]{
  const errors:string[]=[];
  if(!stage.name.trim()||stage.name.length>120)errors.push("Enter a stage name (up to 120 characters).");
  if(!validIsoDay(stage.startsOn)||!validIsoDay(stage.endsOn)||stage.endsOn<stage.startsOn)errors.push("Choose valid stage dates.");
  for(const [value,label,max] of [[stage.matchCount,"scheduled matches",1000],[stage.teamCount,"participating teams",100]] as const)if(value!==null&&(!Number.isInteger(value)||value<1||value>max))errors.push("Enter a valid number of "+label+".");
  return errors;
}
