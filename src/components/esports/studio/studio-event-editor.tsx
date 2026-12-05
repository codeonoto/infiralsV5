"use client";

import { useState } from "react";
import type { StudioDocument,StudioTieBreaker } from "@/lib/esports/studio-model";
import { eventPlan } from "@/lib/esports/studio-event-plan";
import { setStudioArtwork,studioImageBackgrounds } from "@/lib/esports/studio-artwork";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import { EsportsSelect } from "../esports-select";
import { StudioEventTags } from "./studio-event-tags";
import { StudioDateField } from "./studio-date-field";
import { StudioEventLogoFields } from "./studio-event-logo-fields";
import { StudioImageField } from "./studio-image-field";
import s from "./studio.module.css";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid, StudioEditorDetails, StudioEditorField, StudioEditorToggle } from "./studio-editor-ui";

const tieNames={wins:"Match wins",eliminations:"Eliminations",placement:"Placement points","last-match-placement":"Last match placement"};
export function StudioEventEditor({document:d,edit}:{document:StudioDocument;edit:(fn:(d:StudioDocument)=>void)=>void}){
  const [organizerText,setOrganizerText]=useState<string|null>(null),[mapText,setMapText]=useState<string|null>(null);
  const plan=eventPlan(d),series=d.event.listingTags?.find(t=>t.kind==="series")?.label??"",tier=d.event.listingTags?.find(t=>t.kind==="tier")?.label??"Unrated";
  const setTag=(kind:"series"|"tier",label:string)=>edit(v=>{
    v.event.listingTags=(v.event.listingTags??[]).filter(t=>t.kind!==kind);
    if(label&&label!=="Unrated")v.event.listingTags.push({kind,label});
  });
  const prizeLabel=(v:StudioDocument)=>new Intl.NumberFormat(v.event.prizeCurrency==="INR"||!v.event.prizeCurrency?"en-IN":"en-US",{style:"currency",currency:v.event.prizeCurrency??"INR",maximumFractionDigits:2}).format(v.event.prizePoolInr);
  return <>
    <StudioEditorCard title="Event identity">
      <p>The name, tier, status, and tags appear on the public event page and event cards.</p>
      <div className={s.fields}>
        <StudioEditorField label="Event name" wide><input value={d.event.name} maxLength={180} onChange={e=>edit(v=>{v.event.name=e.target.value;})}/></StudioEditorField>
        <label>Event series<input value={series} maxLength={80} onChange={e=>setTag("series",e.target.value)}/></label>
        <EsportsSelect label="Tier" value={tier} options={["S-Tier","A-Tier","B-Tier","C-Tier","Unrated"].map(value=>({value,label:value}))} onValueChange={value=>setTag("tier",value)}/>
        <label className={s.fullField}>Organized by<input value={organizerText??d.event.archive!.organizers.join(", ")} onBlur={()=>setOrganizerText(null)} onChange={e=>{setOrganizerText(e.target.value);edit(v=>{v.event.organizers=e.target.value.split(",").map(n=>n.trim()).filter(Boolean);v.event.archive!.organizers=v.event.organizers;});}}/></label>
        <div className={s.fullField}><StudioEventTags status={d.status} onStatusChange={value=>edit(v=>{v.status=value as StudioDocument["status"];})} tags={d.event.customTags} onChange={tags=>edit(v=>{v.event.customTags=tags;delete v.event.statusBadge;})}/></div>
        <StudioEditorField label="Public overview" hint="Summarize the tournament and any limits in the available results." wide><textarea value={d.event.coverageNote??""} rows={3} maxLength={1500} onChange={e=>edit(v=>{v.event.coverageNote=e.target.value;})}/></StudioEditorField>
      </div>
    </StudioEditorCard>
    <StudioEditorCard title="Viewer settings">
      <StudioEditorToggle label="Show team country flags" checked={competitionShowsTeamFlags({...d.event,teams:d.event.archive?.teams ?? []})}
        onChange={checked => edit(next => { next.event.showTeamFlags=checked; })}/>
    </StudioEditorCard>
    <StudioEditorCardGrid wide>
    <StudioEditorCard title="Schedule & venue">
      <div className={s.fields}>
        <StudioDateField label="Start date" value={d.event.startsOn} max={d.event.endsOn} onChange={value=>edit(v=>{v.event.startsOn=value;delete v.event.datesLabel;})}/>
        <StudioDateField label="End date" value={d.event.endsOn} min={d.event.startsOn} onChange={value=>edit(v=>{v.event.endsOn=value;delete v.event.datesLabel;})}/>
        <StudioEditorField label="Venue" hint="Enter the venue and city, or Online." wide><input value={d.event.checkpoint.venue} onChange={e=>edit(v=>{v.event.checkpoint.venue=e.target.value;})}/></StudioEditorField>
      </div>
    </StudioEditorCard>
    <StudioEditorCard title="Prize pool">
      <p>Enter the published total and its split. Individual winner amounts are managed in Awards.</p>
      <div className={s.fields}>
        <EsportsSelect label="Currency" value={d.event.prizeCurrency??"INR"} options={["INR","USD","CNY"].map(value=>({value,label:value}))} onValueChange={value=>edit(v=>{v.event.prizeCurrency=value as "INR"|"USD"|"CNY";v.event.prizePool=prizeLabel(v);})}/>
        <label>Total prize pool<input type="number" min={0} step="0.01" value={d.event.prizePoolInr} onChange={e=>edit(v=>{v.event.prizePoolInr=Number(e.target.value);v.event.prizePool=prizeLabel(v);})}/></label>
        <label>Team prizes<input type="number" min={0} step="0.01" value={d.event.teamPrizePoolInr} onChange={e=>edit(v=>{v.event.teamPrizePoolInr=Number(e.target.value);})}/></label>
        <label>Individual awards<input type="number" min={0} step="0.01" value={d.event.awardPrizePoolInr} onChange={e=>edit(v=>{v.event.awardPrizePoolInr=Number(e.target.value);})}/></label>
      </div>
    </StudioEditorCard>
    </StudioEditorCardGrid>
    <StudioEditorCard title="Event artwork">
      <div className={s.fields}>
        <StudioEventLogoFields document={d} edit={edit}/>
        <StudioImageField label="Event banner" kind="banner" eventId={d.event.id} value={d.event.bannerSrc} background={d.event.bannerBackground} artwork={d.artwork?.['event-banner']} onChange={(src,artwork,variants)=>edit(v=>{v.event.bannerSrc=src;v.event.cardBannerSrc=variants?.card??src;v.event.bannerKind=src?"photo":"logo";v.event.bannerPosition="center";v.event.bannerBackground=studioImageBackgrounds[artwork?.views.detail.background??"none"];v.event.cardBannerBackground=studioImageBackgrounds[artwork?.views.card.background??"none"];setStudioArtwork(v,'event-banner',artwork);})}/>
      </div>
    </StudioEditorCard>
    <StudioEditorDetails title="Tournament plan">
      <p>Use the announced counts for the event. Recorded results and rosters are managed in their own sections.</p>
      <div className={s.fields}>{([["teams","Participating teams"],["finalists","Finalists"],["stages","Stages"],["matches","Total matches"]] as const).map(([key,label])=><label key={key}>{label}<input type="number" min={1} value={plan[key]??""} onChange={e=>edit(v=>{v.eventPlan={...eventPlan(v),[key]:e.target.value?Number(e.target.value):null};})}/></label>)}</div>
    </StudioEditorDetails>
    <StudioEditorDetails title="Scoring rules">
      <p>Placement points and tie-break priorities are applied to the scorecards in Matches.</p>
      <div className={s.scoring}>{Array.from({length:16},(_,i)=>i+1).map(rank=><label key={rank}>Place {rank}<input aria-label={"Placement "+rank+" points"} type="number" min={0} max={1000} value={d.event.archive!.placementPoints[String(rank)]??0} onChange={e=>edit(v=>{v.event.archive!.placementPoints[String(rank)]=Number(e.target.value);})}/></label>)}</div>
      <label className={s.note}>Map pool<input value={mapText??d.event.archive!.maps.join(", ")} onBlur={()=>setMapText(null)} onChange={e=>{setMapText(e.target.value);edit(v=>{v.event.archive!.maps=e.target.value.split(",").map(n=>n.trim()).filter(Boolean);});}}/></label>
      <h3 className={s.sectionTitle}>Tie-break order</h3>
      <div className={s.fields}>{(d.tieBreakers??["wins","eliminations"]).map((rule,i)=><EsportsSelect key={i} label={"Priority "+(i+1)} value={rule} onValueChange={value=>edit(v=>{v.tieBreakers??=["wins","eliminations"];v.tieBreakers[i]=value as StudioTieBreaker;})} options={Object.entries(tieNames).map(([value,label])=>({value,label}))}/>)}</div>
      <div className={s.actions}>
        <StudioEditorButton disabled={(d.tieBreakers??["wins","eliminations"]).length>=4} onClick={()=>edit(v=>{v.tieBreakers??=["wins","eliminations"];const next=(Object.keys(tieNames) as StudioTieBreaker[]).find(key=>!v.tieBreakers!.includes(key));if(next)v.tieBreakers.push(next);})}>Add tie-break</StudioEditorButton>
        <StudioEditorButton onClick={()=>edit(v=>{v.tieBreakers??=["wins","eliminations"];v.tieBreakers.pop();})} disabled={!(d.tieBreakers??["wins","eliminations"]).length}>Remove last</StudioEditorButton>
      </div>
    </StudioEditorDetails>
    <StudioEditorCard title="Official source">
      <StudioEditorField label="Event or results URL" hint="Link to the organizer announcement or the published results."><input type="url" value={d.sourceUrl} onChange={e=>edit(v=>{v.sourceUrl=e.target.value;})} placeholder="https://"/></StudioEditorField>
    </StudioEditorCard>
  </>;
}
