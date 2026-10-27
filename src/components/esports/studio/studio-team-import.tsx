"use client";
import Image from "next/image";
import { useRef,useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { MagnifyingGlassIcon,UploadSimpleIcon,XIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import type { StudioDocument } from "@/lib/esports/studio-model";
import type { EventArchiveTeam } from "@/lib/esports/types";
import { existingStudioTeam,importStudioTeams,parseStudioTeamImport,type StudioTeamSource } from "@/lib/esports/studio-team-import";
import { EsportsSelect } from "../esports-select";
import s from "./studio.module.css";

export function StudioTeamImport({draft:d,sources,container,onClose,edit}:{draft:StudioDocument;sources:StudioTeamSource[];container:HTMLElement|null;onClose:()=>void;edit:(fn:(d:StudioDocument)=>void)=>void}){
  const available=sources.filter(source=>source.game===d.event.game&&source.id!==d.event.id&&source.teams.length).sort((a,b)=>b.endsOn.localeCompare(a.endsOn));
  const previous=available.find(source=>source.endsOn<=d.event.startsOn)??available[0];
  const [source,setSource]=useState(previous?.id??"file"),[uploaded,setUploaded]=useState<EventArchiveTeam[]>([]),[selected,setSelected]=useState<string[]>([]),[query,setQuery]=useState(""),[copyRoster,setCopyRoster]=useState(true),file=useRef<HTMLInputElement>(null);
  const rows=source==="file"?uploaded:available.find(s=>s.id===source)?.teams??[],filtered=rows.filter(t=>(t.name+" "+t.code).toLowerCase().includes(query.toLowerCase())),eligible=filtered.filter(t=>!existingStudioTeam(d.event.archive!.teams,t)),chosen=rows.filter(t=>selected.includes(t.id)&&!existingStudioTeam(d.event.archive!.teams,t));
  async function upload(input:File){try{if(input.size>2*1024*1024)throw Error("Use a team file smaller than 2 MB.");setUploaded(parseStudioTeamImport(await input.text()));setSource("file");setSelected([]);notify.success("Team list loaded. Select teams to add.");}catch(e){notify.error(e instanceof Error?e.message:"Could not read team file.");}finally{if(file.current)file.current.value="";}}
  function add(){
    if(!chosen.length){notify.info("Select at least one team.");return;}
    const candidate=structuredClone(d);
    try{const count=importStudioTeams(candidate,chosen,copyRoster);edit(v=>{v.event.archive!.teams=candidate.event.archive!.teams;});notify.success(count+" teams added to this section. Save teams to keep them.");onClose();}catch(e){notify.error(e instanceof Error?e.message:"Could not import teams.");}
  }
  return <Dialog.Root open onOpenChange={open=>{if(!open)onClose();}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.creationDialog} aria-describedby={undefined}><div className={s.importDialog}>
    <header className={s.creationHeader}><Dialog.Title>Import teams</Dialog.Title><Dialog.Close asChild><button type="button" aria-label="Close team import"><XIcon size={20}/></button></Dialog.Close></header>
    <div className={s.creationBody}><div className={s.importControls}><EsportsSelect label="Import from event" value={source} options={[...available.map(e=>({value:e.id,label:e.name})),{value:"file",label:"JSON file / event export"}]} onValueChange={value=>{setSource(value);setSelected([]);}}/><input hidden ref={file} type="file" accept=".json,application/json" aria-label="Upload team JSON" onChange={e=>{if(e.target.files?.[0])void upload(e.target.files[0]);}}/><button type="button" onClick={()=>file.current?.click()}><UploadSimpleIcon size={17} aria-hidden="true"/>Import JSON</button></div>
    <label className={s.searchField}><MagnifyingGlassIcon size={17} aria-hidden="true"/><input type="search" aria-label="Search import teams" placeholder="Search teams" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className={s.importSelection}>{previous&&<button type="button" onClick={()=>{setSource(previous.id);setSelected([]);setQuery("");}}>Use last event</button>}<label className={s.check}><input type="checkbox" checked={eligible.length>0&&eligible.every(t=>selected.includes(t.id))} onChange={e=>setSelected(old=>e.target.checked?[...new Set([...old,...eligible.map(t=>t.id)])]:old.filter(id=>!eligible.some(t=>t.id===id)))}/>Select all shown</label><span>{chosen.length} selected</span></div>
    <div className={s.importTeams}>{filtered.map(t=>{const exists=existingStudioTeam(d.event.archive!.teams,t);return <label key={t.id} className={s.importTeam} data-added={exists}><input type="checkbox" disabled={exists} checked={exists||selected.includes(t.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,t.id]:old.filter(id=>id!==t.id))}/>{t.logoSrc&&<Image src={t.logoSrc} style={{background:t.logoBackground??"#28292e"}} width={42} height={42} alt="" unoptimized/>}<span><strong>{t.name}</strong><small>{t.code} · {exists?"Already added":t.roster.length+" roster members"}</small></span></label>;})}{!filtered.length&&<div className={s.empty}>{rows.length?"No matching teams.":"Choose an event or upload a team list."}</div>}</div>
    <label className={s.check}><input type="checkbox" checked={copyRoster} onChange={e=>setCopyRoster(e.target.checked)}/>Include player and staff rosters</label>
    </div><footer className={s.creationFooter}><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close><button type="button" className={s.primary} disabled={!chosen.length} onClick={add}>Add {chosen.length} teams</button></footer>
  </div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
