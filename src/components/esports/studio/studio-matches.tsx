"use client";
import Image from "next/image";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { PlusIcon,PencilSimpleIcon,TrashIcon } from "@phosphor-icons/react";
import type { StudioDocument,StudioMatch } from "@/lib/esports/studio-model";
import { studioMaps } from "@/lib/esports/studio-maps";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { dailyMatchNumber } from "@/lib/esports/studio-match-validation";
import { studioMatchDay } from "@/lib/esports/studio-day-schedule";
import { applyStudioMatch,type StudioStage } from "@/lib/esports/studio-match-operations";
import { EsportsSelect } from "../esports-select";
import { StudioAddMatch } from "./studio-add-match";
import { StudioStageDialog } from "./studio-stage-dialog";
import { applyStudioStage,deleteStudioStage } from "@/lib/esports/studio-stage-plan";
import { StudioImportButton } from "./studio-import-dialog";
import { StudioStageTeams } from "./studio-stage-progression";
import live from "../bgmi-live-feed.module.css";
import s from "./studio.module.css";
import { StudioDialog } from "./studio-dialog";
import { StudioMatchCsv } from "./studio-match-csv";
import { StagePosterDownload } from "../stage-poster-download";
import type { StagePosterData } from "../stage-poster";
import { defaultEsportsAccent } from "@/lib/esports/accent-color";
import { stagePosterGame, stagePosterOfficialUrl } from "@/lib/esports/stage-poster";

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
    {!stage.days&&<p>Add the teams, groups and match days for this stage before creating a match.</p>}
    <section className={s.stageManager} aria-label="Selected stage"><div className={s.stagePicker}><EsportsSelect label="Stage" value={d.stageId} options={d.event.archive!.stages.map(stage=>({value:stage.id,label:stage.name}))} onValueChange={id=>edit(v=>{v.stageId=id;})}/><button type="button" onClick={()=>setStageDialog({})}><PlusIcon size={17} aria-hidden="true"/>New stage</button><button type="button" onClick={()=>setStageDialog({stage})}><PencilSimpleIcon size={17} aria-hidden="true"/>Edit stage</button><button type="button" disabled={d.event.archive!.stages.length<2} title={d.event.archive!.stages.length<2?"Keep at least one stage in the event":undefined} onClick={()=>setDeletingStage(stage)}><TrashIcon size={17} aria-hidden="true"/>Delete stage</button></div><div className={s.stageCounts}><div><strong>{matches.length} matches</strong>{maps.map(map=><span key={map}>{map}<b>{matches.filter(m=>m.map.toLowerCase()===map.toLowerCase()).length}</b></span>)}{unknown>0&&<span>Map pending / unreported<b>{unknown}</b></span>}</div><button type="button" className={s.primary} disabled={!stage.days?.length||!stage.teamIds?.length} title={!stage.days?.length?"Add teams and match days to this stage first":undefined} onClick={()=>setMatchDialog({})}><PlusIcon size={17} aria-hidden="true"/>Add match</button></div></section>
    {stage.baseline&&<p>Verified totals cover Matches 1–{stage.baseline.throughMatch}. Earlier scorecards are included in those totals. To correct them, import revised stage totals or complete all covered scorecards.</p>}
    <StudioMatchCsv document={d} edit={edit} container={container}/>
    <div className={s.matchCards} aria-label="Stage match cards">{matches.map((match,index)=>{
      const winner=match.status==="completed"?match.results.find(r=>r.rank===1&&r.eliminations!==null):match.reportedWinner?{...match.reportedWinner,rank:1,bonus:match.reportedWinner.bonus}:undefined,team=winner?d.event.archive!.teams.find(t=>t.id===winner.teamId):undefined,position=d.event.archive!.placementPoints["1"]??0;
      return <article className={s.matchCard} key={match.id} aria-label={"Match "+match.number} data-completed={match.status==="completed"}>
        <div className={s.matchCardBody}><span className={live.matchNumber}>{String(match.number).padStart(2,"0")}</span><div className={s.matchCardInfo}><header><strong>{match.map||"Map pending"}</strong><span className={[live.scheduleState,winner?live.winnerBadge:""].join(" ")}>{winner?<><span className={live.chicken}><Image preload={index<4} src="/dev/esports-artwork/chicken?v=oracle-20261027" alt="" width={28} height={28} unoptimized/></span>Winner</>:match.status==="completed"?"Result pending":match.status==="reported"?"Scorecard pending":match.status==="live"?"Awaiting result":"Upcoming"}</span></header><dl className={s.cardMeta}><div><dt>Day</dt><dd>{studioMatchDay(d,match)}</dd></div><div><dt>Match</dt><dd>{dailyMatchNumber(d,match)}</dd></div><div className={s.cardMetaWide}><dt>Date</dt><dd><time dateTime={match.date}>{formatEsportsDate(match.date)}</time></dd></div></dl><div className={s.cardWinner}>{team?<>{team.logoSrc&&<Image preload={index<4} src={team.logoSrc} style={{background:team.logoBackground??"#28292e"}} alt="" width={32} height={32} unoptimized/>}<strong>{team.name}</strong></>:<span>Awaiting result</span>}</div></div></div>
        <div className={[live.scoreBreakdown,s.cardScores].join(" ")}>{[["Total",winner?position+winner.eliminations!+winner.bonus:null],["Elims",winner?.eliminations??null],["Placement",winner?position:null]].map(([label,value])=><span key={String(label)}><small>{label}</small><strong>{value??"—"}</strong></span>)}</div>
        <footer><button type="button" aria-label={"Edit match "+match.number} onClick={()=>editMatch(match)}><PencilSimpleIcon size={16} aria-hidden="true"/>Edit</button><button type="button" aria-label={"Delete match "+match.number} onClick={()=>setDeleting(match)}><TrashIcon size={16} aria-hidden="true"/>Delete</button></footer>
      </article>;
    })}</div>
    {!matches.length&&<div className={s.empty}>No matches added to this stage.</div>}
    <hr className={s.sectionDivider}/><section className={s.panel} aria-label="Stages"><header className={s.panelHeader}><h2>Stages</h2><StudioImportButton document={d} kinds={["stage","standings"]} container={container} edit={edit}/><button type="button" onClick={()=>setStageDialog({})}>Add stage</button></header><div className={s.stageCards}>{[...d.event.archive!.stages].sort((a,b)=>b.startsOn.localeCompare(a.startsOn)||b.endsOn.localeCompare(a.endsOn)).map(stage=>{const poster=stagePosterFor(d,stage);return <article className={s.stageCard} key={stage.id}><h3>{stage.name}</h3><p>{stage.teamIds?.length??stage.teamCount??"TBD"} teams · {stage.days?.length??"TBD"} days · {stage.matchCount??"TBD"} matches</p><StudioStageTeams stage={stage} teams={d.event.archive!.teams}/>{stage.smash&&<p>Smash: Day {stage.smash.day} · {stage.smash.threshold??"TBD"} points</p>}<footer><button type="button" onClick={()=>setStageDialog({stage})}>Edit stage</button><button type="button" onClick={()=>edit(v=>{v.stageId=stage.id;})}>View matches</button>{poster&&<StagePosterDownload data={poster} defaultAccent={defaultEsportsAccent}/>}<button type="button" disabled={d.event.archive!.stages.length<2} onClick={()=>setDeletingStage(stage)}><TrashIcon size={16} aria-hidden="true"/>Delete stage</button></footer></article>;})}</div></section>
    {matchDialog&&<StudioAddMatch document={d} existing={matchDialog.match} container={container} onClose={()=>setMatchDialog(null)} onAdd={(match,note)=>{edit(value=>{applyStudioMatch(value,match);value.note=note;});onSelectMatch(match.id);}}/>}
    {deletingStage&&<StudioDialog title={`Delete stage · ${deletingStage.name}?`} container={container} onClose={()=>setDeletingStage(null)} applyLabel="Delete stage" disabled={d.event.archive!.stages.length<2} onApply={()=>{edit(value=>deleteStudioStage(value,deletingStage.id));onSelectMatch("");setDeletingStage(null);}}><p>This removes the stage, its {d.matches.filter(match=>match.stageId===deletingStage.id).length} matches, {d.event.checkpoint.broadcasts.filter(broadcast=>broadcast.stageId===deletingStage.id).length} broadcasts and its qualification links from this draft. Registered teams and rosters stay in the event.</p><p>Save matches to keep the deletion. Cancel the section or use Undo to restore it before saving. Publish remains a separate step.</p></StudioDialog>}
    {stageDialog&&<StudioStageDialog document={d} stage={stageDialog.stage} container={container} onClose={()=>setStageDialog(null)} onApply={stage=>edit(value=>{applyStudioStage(value,stage);})}/>}
    <Dialog.Root open={Boolean(deleting)} onOpenChange={open=>{if(!open)setDeleting(null);}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.switchDialog} aria-describedby={undefined}><Dialog.Title>Delete Match {deleting?.number}?</Dialog.Title><div className={s.actions}><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close><button type="button" onClick={()=>{if(!deleting)return;edit(value=>{value.matches=value.matches.filter(m=>m.id!==deleting.id);if(!value.matches.some(m=>m.status==="live"))value.liveUntil=null;});setDeleting(null);}}>Delete match</button></div></Dialog.Content></Dialog.Portal></Dialog.Root>
  </>;
}
