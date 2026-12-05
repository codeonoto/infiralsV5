"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import type { PublishedCompetition } from "@/lib/esports/competition";
import { competitionEventHref, competitionListingCategory, competitionListingStatus } from "@/lib/esports/competition-listing";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { esportsHref } from "@/lib/esports/section-navigation";
import type { CompletedEsportsEvent, GameId, PubgmOfficialFeed, ScheduledEsportsEvent } from "@/lib/esports/types";
import { EsportsSelect } from "./esports-select";
import { CompletedEventList } from "./completed-event-list";
import { OngoingEventList } from "./esports-live-dashboard";
import { EsportsEditorialLink } from "./esports-editorial-link";
import { EsportsFrameDivider, EsportsSectionFrame } from "./esports-section-frame";
import { EsportsSectionSearch } from "./esports-section-search";
import frame from "./esports-section-frame.module.css";
import { EsportsEmptyState } from "./esports-empty-state";
import s from "./esports-match-calendar.module.css";

export function EsportsEventDirectory({ game, view, competitions, events, schedule, initial }: {
  game:GameId; view:"ongoing"|"past"; competitions:PublishedCompetition[]; events:CompletedEsportsEvent[];
  schedule:ScheduledEsportsEvent[]; initial?:PubgmOfficialFeed;
}) {
  const [search,setSearch]=useState("");
  const [year,setYear]=useState("");
  const [region,setRegion]=useState("");
  const [tier,setTier]=useState("");
  const [phase,setPhase]=useState("");
  const [season,setSeason]=useState("");
  const gameRecords=competitions.filter(record => record.game===game && !record.published.supersededBy);
  const candidateRecords=gameRecords.filter(record => (competitionListingCategory(record)==="past")===(view==="past"));
  const match=(title:string,date:string|undefined|null, regionTag?:string, tierTag?:string)=>{
    const detectedYear=date?.match(/\b\d{4}\b/)?.[0];
    return title.toLowerCase().includes(search.trim().toLowerCase()) && (!year || detectedYear===year) &&
      (!region || region===regionTag) && (!tier || tier===tierTag);
  };
  const option=(value:string)=>({value,label:value});
  const unique=(values:(string|null|undefined)[])=>[...new Set(values.filter((value):value is string=>Boolean(value)))].sort().map(option);
  const years=unique([...candidateRecords.map(({published})=>(published.startsOn ?? published.endsOn)?.slice(0,4)),
    ...(view==="past" ? events.map(item=>item.startsOn.slice(0,4)) : schedule.map(item=>(item.startsOn ?? item.dates).match(/\b\d{4}\b/)?.[0]))]);
  const regions=unique(candidateRecords.map(({published})=>published.region));
  const tiers=unique([...candidateRecords.map(({published})=>published.tier),...schedule.map(item=>item.tier)]);
  const seasons=unique(gameRecords.map(({published})=>published.season));
  const journey=season ? gameRecords.filter(({published}) => published.season === season)
    .sort((a,b) => (a.published.startsOn ?? "9999").localeCompare(b.published.startsOn ?? "9999") || a.published.name.localeCompare(b.published.name)) : [];
  const current=candidateRecords.filter(record=>match(record.published.name,record.published.startsOn ?? record.published.endsOn,record.published.region,record.published.tier) &&
    (!phase || competitionListingCategory(record)===phase));
  const legacy=events.filter(item=>match(item.name,item.startsOn,undefined,item.listingTags?.find(tag=>tag.kind==="tier")?.label));
  const scheduled=schedule.filter(item=>match(item.name,item.startsOn ?? item.dates,undefined,item.tier) && (!phase || item.status.toLowerCase()===phase));
  const filtered = Boolean(search.trim() || year || region || tier || phase || season);
  const hasResults = current.length > 0 || (view === "past" ? legacy.length > 0 : scheduled.length > 0);
  const title = view === "ongoing" ? "Ongoing Events" : "Past Events";
  return <EsportsSectionFrame title={title}
    action={<EsportsEditorialLink href={esportsHref(game,"calendar")}>Match Calendar</EsportsEditorialLink>}>
    <div className={frame.controls} role="group" aria-label="Event filters">
      {seasons.length > 0 && <EsportsSelect label="Season journey" value={season} options={[{value:"",label:"All seasons"},...seasons]} onValueChange={setSeason}/>}
      {!season && <>
      <EsportsSectionSearch label="Find an event" placeholder="Event name" value={search} onValueChange={setSearch}/>
      {years.length > 0 && <EsportsSelect label="Year" value={year} options={[{value:"",label:"All years"},...years]} onValueChange={setYear}/>}
      {regions.length > 0 && <EsportsSelect label="Region" value={region} options={[{value:"",label:"All regions"},...regions]} onValueChange={setRegion}/>}
      {tiers.length > 0 && <EsportsSelect label="Tier" value={tier} options={[{value:"",label:"All tiers"},...tiers]} onValueChange={setTier}/>}
      {view==="ongoing" && <EsportsSelect label="Status" value={phase} options={[{value:"",label:"Ongoing and upcoming"},
        {value:"ongoing",label:"Ongoing"},{value:"upcoming",label:"Upcoming"}]} onValueChange={setPhase}/>}
      </>}
      <button type="button" className={frame.reset} disabled={!filtered} onClick={() => {
        setSearch(""); setYear(""); setRegion(""); setTier(""); setPhase(""); setSeason("");
      }}><ArrowCounterClockwiseIcon size={14} aria-hidden="true"/>Clear filters</button>
    </div>
    <EsportsFrameDivider />
    {season ? <section className={s.routes} aria-label={`${season} events`}>
      {journey.map(record => <article className={s.route} key={record.id}>
        <header><Link href={competitionEventHref(record)}>{record.published.name}</Link><span>{competitionListingStatus(record.published)}</span></header>
        {record.published.startsOn && <p>{formatEsportsDate(record.published.startsOn)}</p>}
      </article>)}
    </section> : filtered && !hasResults ? <EsportsEmptyState announce title="No matching events" description="Try a different year, status or event name."/>
      : view==="ongoing" ? <OngoingEventList game={game} initial={initial} competitions={current} events={scheduled} phase={phase}/>
      : <CompletedEventList game={game} events={legacy} competitions={current} framed/>}
  </EsportsSectionFrame>;
}
