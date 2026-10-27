"use client";

import { formatEsportsDate } from "@/lib/esports/date-time";
import Image from "next/image";
import { ArrowDownIcon, ArrowRightIcon, MapPinIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import type { CompletedEsportsEvent, EventArchiveTeam } from "@/lib/esports/types";
import { TrophyImage } from "./trophy-image";
import live from "./bgmi-live-feed.module.css";

const date=(day:string)=>formatEsportsDate(new Date(day));

export function PubgmProgression({event,onTeamClick}:{event:CompletedEsportsEvent;onTeamClick:(team:EventArchiveTeam)=>void}) {
  const a=event.archive!,routes=a.finalsRoutes??[];
  const final=a.stages.find(stage=>stage.id.endsWith('grand-finals'))!;
  const first=a.stages.find(stage=>stage.id===routes[0]?.stageId);
  const second=a.stages.find(stage=>stage.id===routes[1]?.stageId);
  const onward=first?.rules.find(rule=>rule.destination===second?.name);
  const transfer=onward?.rank.includes('–')?onward.rank.split('–').map(Number):null;
  const transferCount=second?.teamCount??(transfer?transfer[1]-transfer[0]+1:0);
  const teamButton=(id:string,index:number)=>{const team=a.teams.find(team=>team.id===id)!;return <button type="button" key={id} data-source-route={index} onClick={()=>onTeamClick(team)} aria-label={`View ${team.name} details`}><span className={live.teamLogo} style={{background:team.logoBackground}} data-team-logo><Image src={team.logoSrc} alt="" width={32} height={32} unoptimized /></span><span>{team.name}</span><ShieldCheckIcon size={14} aria-hidden="true" /></button>;};
  return <section className={live.printSection} id="progression" aria-labelledby="pubgm-road-title">
    <header className={live.printHeader}><h2 id="pubgm-road-title">Road to final</h2><span>{routes.map(route=>route.places).join(' + ')} · {event.checkpoint.teams.length} finalists</span></header>
    <div className={live.bracketScroll} role="region" aria-label="Qualification playoff bracket"><div className={`${live.playoffBracket} ${live.pubgmBracket}`} data-single-route={routes.length===1||undefined}>
      {routes.map((route,index)=>{const stage=a.stages.find(stage=>stage.id===route.stageId)!;return <section className={live.bracketCard} data-qualifier={index} key={stage.id} id={`stage-${stage.id}`} tabIndex={-1}>
        <header><div><h3>{route.title}</h3><time dateTime={stage.endsOn}>{date(stage.startsOn)} – {date(stage.endsOn)}</time></div><span className={live.roundBadge}><strong>{route.places}</strong><small>Advance</small></span></header>
        <div className={live.bracketTeams} data-dense={route.places>6||undefined}>{route.teamIds.map(id=>teamButton(id,index))}</div>
        <footer><span>{stage.teamCount!==null&&<>{stage.teamCount} {stage.teamCount===1?'team':'teams'} · </>}{route.places} finals {route.places===1?'place':'places'}</span><strong>{route.description}</strong></footer>
      </section>;})}
      {routes.map((route,index)=><a className={`${live.bracketWire} ${live.pubgmFinalWire}`} data-qualifier-wire={index} key={route.stageId} href={`#stage-${final.id}`} aria-label={`${route.places} ${route.places===1?'team':'teams'} from ${route.title} ${route.places===1?'advances':'advance'} to Grand Finals`}><svg className={live.wireTrack} viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true"><path d="M0 1 H100" /></svg><span>{route.places} to final</span><ArrowRightIcon size={18} aria-hidden="true" /></a>)}
      {onward&&<a className={live.pubgmTransfer} href={`#stage-${second!.id}`} aria-label={`${transferCount} teams from ${first!.name} advance to ${second!.name}`}><span>{onward.group==='Each group'?`${onward.rank} in each group`:onward.rank} · {second!.name}</span><ArrowDownIcon size={18} aria-hidden="true" /></a>}
      <section id={`stage-${final.id}`} tabIndex={-1} className={`${live.bracketCard} ${live.bracketFinal}`}><header><TrophyImage size={32} /><div><h3>Grand Finals</h3><time dateTime={final.startsOn}>{date(final.startsOn)} – {date(final.endsOn)}</time></div><span className={live.roundBadge}><strong>{event.checkpoint.teams.length}</strong><small>Teams</small></span></header>
        <div className={live.finalSlots}>{routes.map((route,index)=><span key={route.stageId} data-source-route={index}><strong>{route.places}</strong>{route.title}</span>)}</div>
        <div className={live.bracketTeams} data-dense>{routes.flatMap((route,index)=>route.teamIds.map(id=>teamButton(id,index)))}</div>
        <footer><span><MapPinIcon size={16} aria-hidden="true" />{event.checkpoint.venue}</span><div className={live.stageProgress}><span>Matches complete</span><strong>{event.checkpoint.completedMatches} / {event.checkpoint.stageMatchCount}</strong><progress value={event.checkpoint.completedMatches} max={event.checkpoint.stageMatchCount} aria-label="Grand Finals match progress" /></div></footer>
      </section>
    </div></div>
  </section>;
}
