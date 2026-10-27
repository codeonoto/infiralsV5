"use client";
import { formatEsportsDate } from "@/lib/esports/date-time";
import type { ReactNode } from "react";
import { CalendarBlankIcon,MapPinIcon,UsersThreeIcon,FlagCheckeredIcon,TreeStructureIcon,CrosshairIcon,TrophyIcon,CrownIcon,PlusIcon } from "@phosphor-icons/react";
import { eventPlan } from "@/lib/esports/studio-event-plan";
import type { StudioDocument } from "@/lib/esports/studio-model";
import { EsportsSelect } from "../esports-select";
import { EventCustomTags } from "../event-custom-tags";
import { EventStatusBadge } from "../event-status-badge";
import card from "../completed-event-list.module.css";
import s from "./studio.module.css";
const date=(value:string)=>Number.isFinite(Date.parse(value))?formatEsportsDate(new Date(value)):"—";
export function StudioEventHeader({document:d,events,onSelect,onCreate,owner,tools}:{document:StudioDocument;events:StudioDocument[];onSelect:(id:string)=>void;onCreate:()=>void;owner:boolean;tools:ReactNode}){
  return <section className={s.eventPickerRow} aria-label="Selected event"><EsportsSelect label="Event" value={d.event.id} onValueChange={onSelect} options={events.filter(e=>e.event.game===d.event.game).map(e=>({value:e.event.id,label:e.event.name}))}/>{owner&&<button type="button" onClick={onCreate}><PlusIcon size={17} aria-hidden="true"/>New event</button>}{tools}</section>;
}
export function StudioEventSummary({document:d}:{document:StudioDocument}){
  const plan=eventPlan(d),money=(n:number)=>new Intl.NumberFormat(d.event.prizeCurrency==="INR"||!d.event.prizeCurrency?"en-IN":"en-US",{style:"currency",currency:d.event.prizeCurrency??"INR",maximumFractionDigits:2}).format(n);
  const metrics=[{label:"Participating teams",value:plan.teams,icon:UsersThreeIcon},{label:"Finalists",value:plan.finalists,icon:FlagCheckeredIcon},{label:"Stages",value:plan.stages,icon:TreeStructureIcon},{label:"Matches",value:plan.matches,icon:CrosshairIcon}];
  return <div className={s.eventSummary} aria-label="Event overview">
    <div className={[card.eventMeta,s.pinnedMeta].join(" ")}><div className={card.eventMetaGrid}><div className={card.metaInformation}><dl className={card.eventFacts}><div><dt><CalendarBlankIcon size={15} aria-hidden="true"/>Event dates</dt><dd>{d.event.datesLabel??`${date(d.event.startsOn)} – ${date(d.event.endsOn)}`}</dd></div><div><dt><MapPinIcon size={15} aria-hidden="true"/>Venue</dt><dd>{d.event.checkpoint.venue||"—"}</dd></div></dl><dl className={card.tournamentSummary} data-count="4">{metrics.map(metric=><div key={metric.label}><dt><metric.icon size={14} aria-hidden="true"/>{metric.label}</dt><dd>{metric.value??"—"}</dd></div>)}</dl></div><section className={card.prizeMeta} aria-label="Prize pool"><p className={card.prizeLabel}><TrophyIcon size={18} aria-hidden="true"/>Total prize pool</p><strong className={card.prizeValue}>{d.event.prizePool||money(d.event.prizePoolInr)}</strong><dl className={card.prizeSplit}><div><dt>Teams</dt><dd>{money(d.event.teamPrizePoolInr)}</dd></div><div><dt>Individual awards</dt><dd>{money(d.event.awardPrizePoolInr)}</dd></div></dl></section></div><div className={[card.tags,card.centeredTags].join(" ")}><EventStatusBadge status={d.status} badge={d.event.statusBadge}/>{d.event.listingTags?.map(tag=><span key={tag.kind} data-tag={tag.kind}>{tag.kind==="tier"&&<CrownIcon size={12} aria-hidden="true"/>}{tag.label}</span>)}<EventCustomTags tags={d.event.customTags}/>{!!d.event.archive?.organizers.length&&<><i className={card.tagsDivider} aria-hidden="true"/><div className={card.organizerBox}><span>Organised by</span><strong>{d.event.archive.organizers.join(" · ")}</strong></div></>}</div></div>
  </div>;
}
