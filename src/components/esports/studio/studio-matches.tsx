"use client";
import { useState } from "react";
import { PlusIcon,PencilSimpleIcon,TrashIcon } from "@phosphor-icons/react";
import type { StudioDocument,StudioMatch } from "@/lib/esports/studio-model";
import { studioMaps } from "@/lib/esports/studio-maps";
import { dailyMatchNumber } from "@/lib/esports/studio-match-validation";
import { studioMatchDay } from "@/lib/esports/studio-day-schedule";
import { applyStudioMatch,type StudioStage } from "@/lib/esports/studio-match-operations";
import { EsportsSelect } from "../esports-select";
import { StudioAddMatch } from "./studio-add-match";
import { StudioStageDialog } from "./studio-stage-dialog";
import { applyStudioStage,deleteStudioStage } from "@/lib/esports/studio-stage-plan";
import { StudioImportButton } from "./studio-import-dialog";
import { StudioStageTeams } from "./studio-stage-progression";
import s from "./studio.module.css";
import { StudioDialog } from "./studio-dialog";
import { StudioMatchCsv } from "./studio-match-csv";
import { StagePosterDownload } from "../stage-poster-download";
import type { StagePosterData } from "../stage-poster";
import { defaultEsportsAccent } from "@/lib/esports/accent-color";
import { stagePosterGame, stagePosterOfficialUrl } from "@/lib/esports/stage-poster";
import { StudioMatchGrid, StudioStageOverview, type StudioMatchEntry } from "./studio-match-cards";
import { StudioEditorButton, StudioEditorCard, StudioEditorNotice } from "./studio-editor-ui";

/** Stage field poster data for the studio Stages list; null when the stage has no entrants yet. */
function stagePosterFor(d:StudioDocument,stage:StudioStage):StagePosterData|null{
  const a=d.event.archive!;
  const ids=stage.teamIds??[...new Set(stage.groups.flatMap(group=>group.teamIds))];
  const teams=ids.flatMap(id=>{const team=a.teams.find(item=>item.id===id);return team?[{id:team.id,name:team.name,code:team.code,logoSrc:team.logoSrc,logoBackground:team.logoBackground,countryCode:team.countryCode}]:[];});
  if(!teams.length)return null;
  return {game:stagePosterGame(d.event.game),event:d.event.name,stage:stage.name,startsOn:stage.startsOn,endsOn:stage.endsOn,dayCount:stage.days?.length||undefined,teams,groups:stage.groups,eventLogoSrc:d.event.logoSrc,eventLogoVariants:d.event.logoVariants,officialUrl:stagePosterOfficialUrl(d.event.game)};
}

export function StudioMatches({document:d,edit,container,onSelectMatch}:{document:StudioDocument;edit:(fn:(d:StudioDocument)=>void)=>void;container:HTMLElement|null;onSelectMatch:(id:string)=>void}){
  const [matchDialog,setMatchDialog]=useState<{match?:StudioMatch}|null>(null),[stageDialog,setStageDialog]=useState<{stage?:StudioStage}|null>(null),[deleting,setDeleting]=useState<StudioMatch|null>(null);
  const [deletingStage,setDeletingStage]=useState<StudioStage|null>(null);
  const stage=d.event.archive!.stages.find(stage=>stage.id===d.stageId)!,matches=d.matches.filter(m=>m.stageId===d.stageId).toSorted((a,b)=>a.number-b.number),maps=studioMaps(d),unknown=matches.filter(m=>!maps.some(map=>map.toLowerCase()===m.map.toLowerCase())).length;
  function editMatch(match:StudioMatch){onSelectMatch(match.id);setMatchDialog({match});}
  return <>
    <StudioStageOverview picker={<EsportsSelect menuAppearance="profile" label="Stage" value={d.stageId}
      options={d.event.archive!.stages.map(item=>({value:item.id,label:item.name}))} onValueChange={id=>edit(v=>{v.stageId=id;})}/>} controls={<>
      <StudioEditorButton onClick={()=>setStageDialog({})}><PlusIcon size={17} aria-hidden="true"/>Add stage</StudioEditorButton>
      <StudioEditorButton onClick={()=>setStageDialog({stage})}><PencilSimpleIcon size={17} aria-hidden="true"/>Edit stage</StudioEditorButton>
      <StudioEditorButton disabled={d.event.archive!.stages.length<2} title={d.event.archive!.stages.length<2?"Keep at least one stage in the event":undefined}
        onClick={()=>setDeletingStage(stage)}><TrashIcon size={17} aria-hidden="true"/>Delete stage</StudioEditorButton>
      <StudioMatchCsv document={d} edit={edit} container={container}/>
    </>} stats={<>
      <strong>{matches.length} matches</strong>
      {maps.map(map=><span key={map}>{map}<b>{matches.filter(m=>m.map.toLowerCase()===map.toLowerCase()).length}</b></span>)}
      {unknown>0&&<span>Map pending<b>{unknown}</b></span>}
    </>} action={
      <StudioEditorButton emphasis="primary" disabled={!stage.days?.length||!stage.teamIds?.length}
        onClick={()=>setMatchDialog({})}>
        <PlusIcon size={16} aria-hidden="true"/>Add match
      </StudioEditorButton>
    } note={(!stage.days?.length || !stage.teamIds?.length) && "Set up teams and match days in Edit stage to add a match."}/>
    {stage.baseline&&<StudioEditorNotice>Verified totals include Matches 1–{stage.baseline.throughMatch}. To correct them, import revised stage totals or complete all covered scorecards.</StudioEditorNotice>}
    <StudioMatchGrid key={stage.id} empty="No matches added to this stage." entries={matches.map((match): StudioMatchEntry => {
      const winner=match.status==="completed"?match.results.find(r=>r.rank===1&&r.eliminations!==null):match.reportedWinner?{...match.reportedWinner,rank:1,bonus:match.reportedWinner.bonus}:undefined,team=winner?d.event.archive!.teams.find(t=>t.id===winner.teamId):undefined,position=d.event.archive!.placementPoints["1"]??0;
      const completed = match.status === "completed";
      const state = completed ? "Completed" : match.status === "reported" ? "Scorecard pending" : match.status === "live" ? "Awaiting result" : "Scheduled";
      return {
        id: match.id, label: `Match ${match.number}`, number: match.number, title: match.map || "Map pending", date: match.date,
        state, completed, result: completed || Boolean(winner), winner: team && { name: team.name, logo: team.logoSrc, background: team.logoBackground ?? "#28292e" },
        points: winner?.eliminations != null ? position + winner.eliminations + winner.bonus : null,
        facts: [{ label: "Day", value: studioMatchDay(d, match) }, { label: "Match of day", value: dailyMatchNumber(d, match) }],
        scores: winner ? [{ label: "Elims", value: winner.eliminations }, { label: "Place points", value: position },
          ...(winner.bonus ? [{ label: "Bonus", value: winner.bonus }] : [])] : undefined,
        actions: <>
          <StudioEditorButton aria-label={`Edit match ${match.number}`} onClick={() => editMatch(match)}><PencilSimpleIcon size={16} aria-hidden="true"/>Edit scorecard</StudioEditorButton>
          <StudioEditorButton iconOnly emphasis="danger" tooltip="Delete match" aria-label={`Delete match ${match.number}`} onClick={() => setDeleting(match)}><TrashIcon size={16} aria-hidden="true"/></StudioEditorButton>
        </>,
      };
    })}/>
    <StudioEditorCard title="Stages" actions={<StudioImportButton document={d} kinds={["stage","standings"]} container={container} edit={edit}/>}>
      <div className={s.stageCards}>{[...d.event.archive!.stages].sort((a,b)=>b.startsOn.localeCompare(a.startsOn)||b.endsOn.localeCompare(a.endsOn)).map(stage=>{const poster=stagePosterFor(d,stage);return <article className={s.stageCard} key={stage.id}><h3>{stage.name}</h3><p>{stage.teamIds?.length??stage.teamCount??"TBD"} teams · {stage.days?.length??"TBD"} days · {stage.matchCount??"TBD"} matches</p><StudioStageTeams stage={stage} teams={d.event.archive!.teams}/>{stage.smash&&<p>Smash: Day {stage.smash.day} · {stage.smash.threshold??"TBD"} points</p>}<footer><button type="button" onClick={()=>setStageDialog({stage})}>Edit stage</button><button type="button" onClick={()=>edit(v=>{v.stageId=stage.id;})}>View matches</button>{poster&&<StagePosterDownload data={poster} defaultAccent={defaultEsportsAccent}/>}<button type="button" disabled={d.event.archive!.stages.length<2} onClick={()=>setDeletingStage(stage)}><TrashIcon size={16} aria-hidden="true"/>Delete stage</button></footer></article>;})}</div>
    </StudioEditorCard>
    {matchDialog&&<StudioAddMatch document={d} existing={matchDialog.match} container={container} onClose={()=>setMatchDialog(null)} onAdd={(match,note)=>{edit(value=>{applyStudioMatch(value,match);value.note=note;});onSelectMatch(match.id);}}/>}
    {deletingStage&&<StudioDialog title={`Delete stage · ${deletingStage.name}?`} destructive container={container} onClose={()=>setDeletingStage(null)} applyLabel="Delete stage" disabled={d.event.archive!.stages.length<2} onApply={()=>{edit(value=>deleteStudioStage(value,deletingStage.id));onSelectMatch("");setDeletingStage(null);}}><p>This removes the stage, its {d.matches.filter(match=>match.stageId===deletingStage.id).length} matches, {d.event.checkpoint.broadcasts.filter(broadcast=>broadcast.stageId===deletingStage.id).length} broadcasts and its qualification links from this draft. Registered teams and rosters stay in the event.</p><p>Save the draft to keep the deletion.</p></StudioDialog>}
    {stageDialog&&<StudioStageDialog document={d} stage={stageDialog.stage} container={container} onClose={()=>setStageDialog(null)} onApply={stage=>edit(value=>{applyStudioStage(value,stage);})}/>}
    {deleting && <StudioDialog title={`Delete Match ${deleting.number}?`} compact destructive container={container} onClose={() => setDeleting(null)} applyLabel="Delete match"
      onApply={() => { edit(value => { value.matches = value.matches.filter(m => m.id !== deleting.id); if (!value.matches.some(m => m.status === "live")) value.liveUntil = null; }); setDeleting(null); }}>
      <p>The match and its results will be removed from the draft.</p>
    </StudioDialog>}
  </>;
}
