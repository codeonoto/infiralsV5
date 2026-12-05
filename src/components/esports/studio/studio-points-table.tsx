"use client";
import { useState } from "react";
import { projectStudioEvent,type StudioDocument } from "@/lib/esports/studio-model";
import type { BmsdTeam,BmsdCheckpoint } from "@/lib/esports/types";
import { SplitStandings } from "../bgmi-showdown";
import { EsportsSelect } from "../esports-select";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid } from "./studio-editor-ui";
import live from "../bgmi-live-feed.module.css";
import s from "./studio.module.css";

export function StudioPointsTable({document,now,container,archiveStandings,onEditMatches}:{document:StudioDocument;now:number;container:HTMLElement|null;archiveStandings?:BmsdCheckpoint;onEditMatches:()=>void}){
  const [selectedStage,setSelectedStage]=useState(document.stageId),[team,setTeam]=useState<BmsdTeam|null>(null);
  const [source,setSource]=useState<string|null>(null);
  const stageId=document.event.archive!.stages.some(stage=>stage.id===selectedStage)?selectedStage:document.stageId;
  const stage=document.event.archive!.stages.find(stage=>stage.id===stageId)!;
  const draft={...document,stageId,liveFeed:{enabled:false,stageId}};
  const event=projectStudioEvent(draft,new Date(now).toISOString(),now);
  const archived=archiveStandings?.stage===stage.name?archiveStandings:undefined;
  const incomplete=Boolean(archived&&!stage.baseline&&document.matches.filter(match=>match.stageId===stageId&&match.status==="completed").length<archived.standingsAfter);
  const selectedSource=source??(incomplete?"archive":"recorded");
  const useArchive=Boolean(archived&&selectedSource==="archive");
  const checkpoint=useArchive?{...archived!,teams:archived!.teams.map(row=>{const team=document.event.archive!.teams.find(team=>team.id===row.id);return team?{...row,team:team.name,code:team.code,countryCode:team.countryCode,logoSrc:team.logoSrc,logoBackground:team.logoBackground,roster:team.roster}:row;})}:event.checkpoint;
  return <div className={[s.pointsTable,live.page].join(" ")}>
    <StudioEditorCard title="Standings controls" actions={<StudioEditorButton onClick={onEditMatches}>Open Matches</StudioEditorButton>}><div className={s.pointsControls}><EsportsSelect label="Stage" value={stageId} options={document.event.archive!.stages.map(stage=>({value:stage.id,label:stage.name}))} onValueChange={id=>{setSelectedStage(id);setSource(null);}}/>{archived&&<EsportsSelect label="Standings source" value={selectedSource} options={[{value:"archive",label:"Saved archive standings"},{value:"recorded",label:"Recorded scorecards"}]} onValueChange={setSource}/>}<p>{useArchive?"Saved archive totals. Individual match coverage may be incomplete.":"Calculated from recorded match results and stage totals. Update scores in Matches."}</p></div></StudioEditorCard>
    <StudioEditorCard title="Stage standings"><SplitStandings posterEvent={event} data={checkpoint} inspectTeam={setTeam} caption={useArchive?undefined:"Draft standings calculated from recorded scorecards and stage totals."}/></StudioEditorCard>
    {team&&<StudioDialog title={team.team} container={container} onClose={()=>setTeam(null)}><StudioEditorCard title="Roster">{team.roster?.length ? <StudioEditorCardGrid>{team.roster.map(player => <StudioEditorCard key={player.id} title={player.name}><p>{player.role}</p></StudioEditorCard>)}</StudioEditorCardGrid> : <p>No roster recorded.</p>}</StudioEditorCard></StudioDialog>}
  </div>;
}
