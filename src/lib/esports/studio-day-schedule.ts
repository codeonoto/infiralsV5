import type { StudioDocument,StudioMatch } from "./studio-model";
import type { BmsdMatch } from "./types";
import { stageMatchNumber } from "./studio-stage-plan";
export function studioMatchDay(d:StudioDocument,m:StudioMatch){
  const start=d.event.archive!.stages.find(s=>s.id===m.stageId)?.startsOn??d.event.startsOn;
  return m.day??Math.max(1,Math.floor((Date.parse(m.date)-Date.parse(start))/86400000)+1);
}
export function studioDaySchedule(d:StudioDocument,now:number){
  const stage=d.event.archive!.stages.find(s=>s.id===d.stageId)!,matches=d.matches.filter(m=>m.stageId===d.stageId&&!(d.status==="completed"&&m.status==="upcoming")).toSorted((a,b)=>a.date.localeCompare(b.date)||a.number-b.number),completed=matches.filter(m=>m.status==="completed"||m.status==="reported");
  const current=matches.find(m=>m.status==="live")??matches.filter(m=>m.status==="completed"||m.status==="reported").at(-1)??matches[0],date=current?.date??stage.startsOn,day=current?studioMatchDay(d,current):1;
  const convert=(m:StudioMatch):BmsdMatch=>{
    const base={id:m.id,number:m.number,dayMatchNumber:m.dayMatchNumber??matches.filter(n=>n.date===m.date&&n.number<=m.number).length,map:m.map,resultRecorded:m.status==="completed"||m.status==="reported"},winner=m.results.find(r=>r.rank===1);
    if(m.status==="reported")return m.reportedWinner?{...base,status:"Completed",winnerId:m.reportedWinner.teamId,finishPoints:m.reportedWinner.eliminations,positionPoints:m.reportedWinner.placement,bonusPoints:m.reportedWinner.bonus,points:m.reportedWinner.eliminations+m.reportedWinner.placement+m.reportedWinner.bonus}:{...base,status:"Pending"};
    if(m.status==="completed"&&winner){const position=d.event.archive!.placementPoints["1"]??0;return {...base,status:"Completed",winnerId:winner.teamId,finishPoints:winner.eliminations!,positionPoints:position,bonusPoints:winner.bonus,points:position+winner.eliminations!+winner.bonus};}
    return {...base,status:m.status==="live"?(d.liveUntil&&Date.parse(d.liveUntil)>now?"Live":"Pending"):"Upcoming"};
  };
  const broadcasts=d.event.checkpoint.broadcasts.filter(b=>(!b.stageId||b.stageId===d.stageId)&&(!b.date||b.date===date));
  const pastDays=[...new Set(completed.map(m=>m.date).filter(value=>value<date))].sort().reverse().map(value=>{
    const rows=completed.filter(m=>m.date===value);
    return {id:d.event.id+"-"+d.stageId+"-"+value,day:studioMatchDay(d,rows[0]),date:value,matches:rows.map(convert),broadcasts:d.event.checkpoint.broadcasts.filter(b=>(!b.stageId||b.stageId===d.stageId)&&b.date===value&&b.kind==="recording"),sources:d.sourceUrl?[{label:"Results source",url:d.sourceUrl}]:[]};
  });
  const last=completed.at(-1);
  const dayMatches=matches.filter(m=>m.date===date).map(convert);
  const slots=stage.days?.find(value=>value.day===day)?.matches??0;
  if(d.status!=="completed"&&!stage.smash?.championTeamId)for(let slot=1;slot<=slots;slot++)if(!dayMatches.some(m=>m.dayMatchNumber===slot))dayMatches.push({id:`${stage.id}-scheduled-${day}-${slot}`,number:stageMatchNumber(stage,day,slot),dayMatchNumber:slot,map:"TBA",status:"Upcoming"});
  return {date,day,standingsDate:last?.date??date,standingsDay:last?studioMatchDay(d,last):day,matches:dayMatches.toSorted((a,b)=>a.dayMatchNumber-b.dayMatchNumber),broadcasts,pastDays};
}
