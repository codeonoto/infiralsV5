"use client";
import Image from "next/image";
import { EsportsCountryPicker } from "../esports-country-picker";
import { TeamNationalityFlag } from "../team-nationality-flag";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import { StudioRosterCard } from "./studio-roster-card";
import { useState } from "react";
import { PlusIcon,TrashIcon,DownloadSimpleIcon,PencilSimpleIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import { validateStudioDocument, type StudioDocument } from "@/lib/esports/studio-model";
import type { EventArchiveTeam, EventRosterMember } from "@/lib/esports/types";
import type { StudioTeamSource } from "@/lib/esports/studio-team-import";
import { StudioTeamImport } from "./studio-team-import";
import { StudioImageField } from "./studio-image-field";
import { StudioDialog } from "./studio-dialog";
import { EsportsSelect } from "../esports-select";
import { setStudioArtwork,studioImageBackgrounds } from "@/lib/esports/studio-artwork";
import s from "./studio.module.css";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid, StudioEditorField, StudioEditorFields } from "./studio-editor-ui";
import {savedTeamLogos,reuseTeamLogo} from "@/lib/esports/studio-team-logos";

export function StudioTeams({draft:d,edit,sources,container}:{draft:StudioDocument;sources:StudioTeamSource[];container:HTMLElement|null;edit:(fn:(d:StudioDocument)=>void)=>void}){
  const [importOpen,setImportOpen]=useState(false),[query,setQuery]=useState(""),[editing,setEditing]=useState<{team?:EventArchiveTeam}|null>(null);
  const [deleting,setDeleting]=useState<EventArchiveTeam|null>(null);
  const teams=d.event.archive!.teams,filtered=teams.filter(team=>[team.name,team.code,...team.roster.map(player=>player.name)].some(value=>value.toLowerCase().includes(query.trim().toLowerCase())));
  const referenced=(id:string)=>d.matches.some(m=>m.results.some(r=>r.teamId===id))||d.event.podium.some(p=>p.teamId===id)||d.event.awards.some(a=>a.teamId===id)||d.event.archive!.stages.some(s=>s.teamIds?.includes(id)||s.groups.some(g=>g.teamIds.includes(id))||s.advancement?.some(r=>r.teamIds.includes(id))||s.baseline?.rows.some(r=>r.teamId===id));
  return <><StudioEditorCard title={`${teams.length} registered teams`} actions={<>
    <StudioEditorButton onClick={()=>setImportOpen(true)}><DownloadSimpleIcon size={17} aria-hidden="true"/>Import from event</StudioEditorButton>
    <StudioEditorButton emphasis="primary" onClick={()=>setEditing({})}><PlusIcon size={16} aria-hidden="true"/>Add team</StudioEditorButton>
    </>}>
    <StudioEditorField label="Search teams or players"><input type="search" value={query} onChange={input => setQuery(input.target.value)}/></StudioEditorField>
    <p aria-live="polite">{filtered.length} of {teams.length} teams</p>
    </StudioEditorCard>
    {filtered.length ? <StudioEditorCardGrid>{filtered.map(team => {
      const inUse = referenced(team.id);
      return <StudioRosterCard key={team.id} name={team.name} code={team.code} logo={team.logoSrc} background={team.logoBackground}
        players={team.roster} badge={<TeamNationalityFlag countryCode={team.countryCode} visible={competitionShowsTeamFlags({...d.event,teams})}/>}
        actions={<>
          <StudioEditorButton aria-label={"Edit " + team.name} onClick={() => setEditing({ team })}><PencilSimpleIcon size={15} aria-hidden="true"/>Edit team</StudioEditorButton>
          <StudioEditorButton emphasis="danger" iconOnly aria-label={"Remove " + team.name} disabled={inUse}
            title={inUse ? "Linked to a stage, match or award" : undefined} onClick={() => setDeleting(team)}><TrashIcon size={15} aria-hidden="true"/></StudioEditorButton>
        </>}/>;
    })}</StudioEditorCardGrid> : <StudioEditorCard><p>{teams.length ? "No teams match your search." : "Add or import the teams taking part in this event."}</p></StudioEditorCard>}
    {editing&&<TeamDialog document={d} sources={sources} existing={editing.team} container={container} onClose={()=>setEditing(null)} onApply={next=>edit(v=>Object.assign(v,next))}/>}
    {deleting&&<StudioDialog destructive title={`Remove ${deleting.name}?`} container={container} onClose={()=>setDeleting(null)} onApply={()=>{edit(v=>{v.event.archive!.teams=v.event.archive!.teams.filter(t=>t.id!==deleting.id);});setDeleting(null);}} applyLabel="Remove team"><p>This removes the unlinked team from the draft. Save this section to keep the change.</p></StudioDialog>}
    {importOpen&&<StudioTeamImport draft={d} sources={sources} container={container} edit={edit} onClose={()=>setImportOpen(false)}/>}
  </>;
}
function TeamDialog({document:d,sources,existing,container,onClose,onApply}:{document:StudioDocument;sources:StudioTeamSource[];existing?:EventArchiveTeam;container:HTMLElement|null;onClose:()=>void;onApply:(d:StudioDocument)=>void}){
  const [working,setWorking]=useState(()=>{const value=structuredClone(d);if(!existing)value.event.archive!.teams.push({id:crypto.randomUUID(),name:"",code:"",logoSrc:"",seed:value.event.archive!.teams.length+1,seedLabel:"Registered",prizeInr:0,roster:[],qualifications:[]});return value;});
  const id=existing?.id??working.event.archive!.teams.at(-1)!.id,team=working.event.archive!.teams.find(t=>t.id===id)!;
  const [member,setMember]=useState<EventRosterMember|null>(null),[logoOpen,setLogoOpen]=useState(false),[logoQuery,setLogoQuery]=useState("");
  const savedLogos=savedTeamLogos(sources,d.event.game,d.event.id);
  const linkedTeams=[...new Map(sources.filter(s=>s.game===d.event.game).flatMap(source=>source.teams.filter(t=>t.id!==team.id).map(t=>[t.entityId??t.id,{value:t.entityId??t.id,label:`${t.name} · ${source.name}`}]))).values()];
  const linkedPlayers=[...new Map(sources.filter(s=>s.game===d.event.game).flatMap(source=>source.teams.flatMap(t=>t.roster.filter(p=>!p.isStaff).map(p=>[p.entityId??p.id,{value:p.entityId??p.id,label:`${p.name} · ${t.name}`}])))).values()];
  const change=(fn:(team:EventArchiveTeam,d:StudioDocument)=>void)=>setWorking(old=>{const next=structuredClone(old);fn(next.event.archive!.teams.find(t=>t.id===id)!,next);return next;});
  function apply(){const errors=validateStudioDocument(working);if(errors.length){notify.error(errors[0]);return;}onApply(working);onClose();}
  return <StudioDialog title={existing?`Edit team · ${existing.name}`:"Add team"} container={container} onClose={onClose} onApply={apply} applyLabel={existing?"Apply team":"Add team"}><StudioEditorCard title="Team identity"><StudioEditorFields>
      <StudioEditorField label="Team name"><input autoFocus value={team.name} maxLength={180} onChange={e=>change(t=>{t.name=e.target.value;})}/></StudioEditorField>
      <StudioEditorField label="Short code" hint="Used on scorecards."><input value={team.code} maxLength={12} onChange={e=>change(t=>{t.code=e.target.value;})}/></StudioEditorField>
      <EsportsCountryPicker value={team.countryCode} onChange={countryCode=>change(t=>{t.countryCode=countryCode;})}/>
      <EsportsSelect label="Global team identity" value={team.entityId??"self"} options={[{value:"self",label:"Separate identity / this team"},...linkedTeams]} onValueChange={value=>change(t=>{t.entityId=value==="self"?undefined:value;})}/>
    </StudioEditorFields></StudioEditorCard>
    <StudioEditorCard title="Team artwork" actions={<StudioEditorButton onClick={()=>setLogoOpen(true)}>Reuse saved logo</StudioEditorButton>}>
      <StudioImageField background={team.logoBackground} label="Team logo" eventId={d.event.id} value={team.logoSrc} artwork={working.artwork?.["team-"+team.id]} onChange={(src,artwork)=>change((t,v)=>{t.logoSrc=src;t.logoBackground=studioImageBackgrounds[artwork?.views.logo.background??"none"];setStudioArtwork(v,"team-"+t.id,artwork);})}/>
    </StudioEditorCard>
    <StudioEditorCard title="Players & staff" actions={<StudioEditorButton onClick={()=>setMember({id:crypto.randomUUID(),name:"",role:"Player",isIgl:false,isStaff:false})}>Add member</StudioEditorButton>}>
      {team.roster.length ? <StudioEditorCardGrid>{team.roster.map(p=><StudioEditorCard title={p.name} key={p.id}>
        <p>{p.role}{p.isIgl?" · IGL":""}{p.isStaff?" · Staff":""}</p>
        <div className={s.actions}><StudioEditorButton onClick={()=>setMember(structuredClone(p))}>Edit member</StudioEditorButton>
          <StudioEditorButton disabled={d.matches.some(m=>m.playerResults?.some(r=>r.playerId===p.id))} onClick={()=>change(t=>{t.roster=t.roster.filter(r=>r.id!==p.id);})}>Remove member</StudioEditorButton></div>
      </StudioEditorCard>)}</StudioEditorCardGrid> : <p>No players or staff added.</p>}
    </StudioEditorCard>
    {logoOpen&&<StudioDialog title="Team logo from past team" layer="nested" container={container} onClose={()=>setLogoOpen(false)}><label className={s.searchField}>Search saved logos<input type="search" value={logoQuery} onChange={e=>setLogoQuery(e.target.value)}/></label><div className={s.stageCards}>{savedLogos.filter(logo=>(logo.name+" "+logo.event).toLowerCase().includes(logoQuery.toLowerCase())).map(logo=><button className={s.savedLogo} type="button" key={logo.id} onClick={()=>{setWorking(old=>{const next=structuredClone(old);reuseTeamLogo(next,id,logo);return next;});setLogoOpen(false);}}><span className={s.entityLogo} style={{background:logo.background??"transparent"}}><Image src={logo.src} alt="" width={52} height={52} unoptimized/></span><strong>{logo.name}<small>{logo.event}</small></strong></button>)}</div>{!savedLogos.length&&<p>No saved team logos are available for this game yet.</p>}</StudioDialog>}
    {member&&<StudioDialog title="Edit roster member" layer="nested" container={container} onClose={()=>setMember(null)} onApply={()=>{if(!member.name.trim()||!member.role.trim()){notify.error("Enter a member name and role.");return;}change(t=>{if(member.isIgl)t.roster.forEach(p=>{p.isIgl=false;});const index=t.roster.findIndex(p=>p.id===member.id);if(index<0)t.roster.push(member);else t.roster[index]=member;});setMember(null);}}><div className={s.fields}><label>Member name<input autoFocus value={member.name} onChange={e=>setMember({...member,name:e.target.value})}/></label><EsportsSelect label="Role" value={member.role} options={[...new Set([member.role,"Player","Assaulter","Support","Sniper","Substitute","Coach","Analyst","Manager"])].map(value=>({value,label:value}))} onValueChange={role=>setMember({...member,role,isStaff:["Coach","Analyst","Manager"].includes(role),isIgl:["Coach","Analyst","Manager"].includes(role)?false:member.isIgl})}/><EsportsSelect label="Global player identity" value={member.entityId??"self"} options={[{value:"self",label:"Separate identity / this player"},...linkedPlayers]} onValueChange={value=>setMember({...member,entityId:value==="self"?undefined:value})}/></div><label className={s.check}><input type="checkbox" disabled={member.isStaff} checked={member.isIgl} onChange={e=>setMember({...member,isIgl:e.target.checked})}/>Confirmed IGL</label><label className={s.check}><input type="checkbox" checked={member.isStaff} onChange={e=>setMember({...member,isStaff:e.target.checked,isIgl:e.target.checked?false:member.isIgl})}/>Staff member</label></StudioDialog>}
  </StudioDialog>;
}
