"use client";
import Image from "next/image";
import { ArrowRightIcon,CheckCircleIcon,UsersThreeIcon } from "@phosphor-icons/react";
import type { CompletedEsportsEvent,EventArchiveStage,EventArchiveTeam } from "@/lib/esports/types";
import { formatEsportsDate } from "@/lib/esports/date-time";
import s from "./studio.module.css";

export function StudioStageTeams({stage,teams}:{stage:EventArchiveStage;teams:EventArchiveTeam[]}){
  const ids=stage.teamIds??[...new Set(stage.groups.flatMap(group=>group.teamIds))];
  const grouped=new Set(stage.groups.flatMap(group=>group.teamIds));
  const other=ids.filter(id=>!grouped.has(id));
  const groups=[...stage.groups,...(other.length?[{name:stage.groups.length?"Other entrants":"Stage entrants",teamIds:other}]:[])];
  return <div className={s.stageGroups}>{groups.map(group=><section className={s.stageGroup} key={group.name} aria-label={group.name}><header><h4>{group.name}</h4><span>{group.teamIds.length} teams</span></header><ul className={s.stageTeamList} data-split={groups.length===1&&group.teamIds.length===16}>{group.teamIds.map(id=>{const team=teams.find(team=>team.id===id);return team?<li key={id}><span className={s.stageTeamLogo} style={{background:team.logoBackground??"transparent"}}>{team.logoSrc?<Image src={team.logoSrc} alt="" width={30} height={30} unoptimized/>:<UsersThreeIcon size={22} aria-hidden="true"/>}</span><span><strong>{team.name}</strong><small>{team.code}</small></span></li>:null;})}</ul>{!group.teamIds.length&&<p>Teams TBD</p>}</section>)}{!ids.length&&!groups.length&&<p>Entrants TBD</p>}</div>;
}

export function StudioStageProgression({event}:{event:CompletedEsportsEvent}){
  const archive=event.archive!;
  return <section className={s.stageProgression} aria-label="Stage qualification diagram"><header className={s.panelHeader}><h2>Road to final</h2><span>{archive.stages.length} stages</span></header><div className={s.progressionGrid}>{[...archive.stages].sort((a,b)=>b.startsOn.localeCompare(a.startsOn)||b.endsOn.localeCompare(a.endsOn)).map(stage=><article className={s.progressionStage} key={stage.id} id={`studio-qualification-${stage.id}`}><header><h3>{stage.name}</h3><p>{formatEsportsDate(stage.startsOn)} – {formatEsportsDate(stage.endsOn)}</p></header><StudioStageTeams stage={stage} teams={archive.teams}/>{Boolean(stage.advancement?.length)&&<footer>{stage.advancement!.map(route=><a href={`#studio-qualification-${route.targetStageId}`} key={route.id}><ArrowRightIcon size={18} aria-hidden="true"/><span><strong>{route.label}</strong><small>{archive.stages.find(target=>target.id===route.targetStageId)?.name} · {route.teamIds.length}/{route.places} confirmed</small></span>{route.teamIds.length===route.places&&<CheckCircleIcon size={18} aria-hidden="true"/>}</a>)}</footer>}</article>)}</div></section>;
}
