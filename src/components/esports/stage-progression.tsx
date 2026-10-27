"use client";
import Image from "next/image";
import { ArrowRightIcon, CheckCircleIcon } from "@phosphor-icons/react";
import type { CompletedEsportsEvent, EventArchiveTeam } from "@/lib/esports/types";
import { formatEsportsDate } from "@/lib/esports/date-time";
import live from "./bgmi-live-feed.module.css";
import s from "./stage-progression.module.css";

export function StageProgression({event,onTeamClick}:{event:CompletedEsportsEvent;onTeamClick?:(team:EventArchiveTeam)=>void}) {
  const a=event.archive!;
  return <section className={live.printSection} aria-label="Stage qualification diagram"><header className={live.printHeader}><h2>Road to final</h2><span>{a.stages.length} stages</span></header><div className={s.flow}>{a.stages.map(stage=>{
    const ids=stage.teamIds??[...new Set(stage.groups.flatMap(g=>g.teamIds))];
    const incoming=a.stages.flatMap(source=>(source.advancement??[]).filter(r=>r.targetStageId===stage.id).flatMap(r=>r.teamIds));
    const direct=ids.filter(id=>!incoming.includes(id));
    return <section className={s.stage} key={stage.id} id={`qualification-${stage.id}`} tabIndex={-1}><header><h3>{stage.name}</h3><span>{ids.length} teams</span></header><p>{formatEsportsDate(stage.startsOn)} to {formatEsportsDate(stage.endsOn)}</p>{stage.groups.map(group=><p key={group.name}>{group.name} · {group.teamIds.length} teams</p>)}<div className={s.teams}>{ids.map(id=>{const team=a.teams.find(t=>t.id===id);if(!team)return null;return <button type="button" key={id} disabled={!onTeamClick} onClick={()=>onTeamClick?.(team)}><span style={{display:"flex",alignItems:"center",gap:10}}><Image src={team.logoSrc} alt="" width={30} height={30} unoptimized style={{objectFit:"contain",background:team.logoBackground??"transparent"}}/>{team.name}</span><small>{incoming.includes(id)?"Qualified":"Stage entrant"}</small></button>;})}{!ids.length&&<p>Entrants TBD</p>}</div>{direct.length>0&&incoming.length>0&&<p>{direct.length} direct entrants · {incoming.length} qualified through earlier stages</p>}<footer>{(stage.advancement??[]).map(route=><a key={route.id} href={`#qualification-${route.targetStageId}`}><ArrowRightIcon size={17} aria-hidden="true"/><span>{route.label}<small>{a.stages.find(s=>s.id===route.targetStageId)?.name} · {route.teamIds.length}/{route.places} confirmed</small></span>{route.teamIds.length===route.places&&<CheckCircleIcon size={16} aria-hidden="true"/>}</a>)}</footer></section>;
  })}</div></section>;
}
