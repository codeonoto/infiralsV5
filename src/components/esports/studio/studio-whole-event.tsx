"use client";
import {useState} from "react";
import type {StudioDocument} from "@/lib/esports/studio-model";
import {wholeEventPrompt,wholeEventTemplate,prepareWholeEventImport,wholeEventCategories,allWholeEventCategories,type WholeEventCategory} from "@/lib/esports/studio-event-import";
import {notify} from "@/components/ui/site-toaster";
import {StudioDialog} from "./studio-dialog";
import {EsportsSelect} from "../esports-select";
import {downloadStudioFile} from "./studio-match-editor";
import s from "./studio.module.css";

export function StudioWholeEvent({base,mode,knownIds,container,onClose,onApply}:{base:StudioDocument;mode:"create"|"update";knownIds:string[];container:HTMLElement|null;onClose:()=>void;onApply:(d:StudioDocument)=>Promise<boolean>|boolean}){
  const [categories,setCategories]=useState<WholeEventCategory[]>(allWholeEventCategories);
  const [status,setStatus]=useState<StudioDocument["status"]>(mode==="create"?"upcoming":base.status),[text,setText]=useState(""),[review,setReview]=useState<ReturnType<typeof prepareWholeEventImport>|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const template=JSON.stringify(wholeEventTemplate(base,mode,status),null,2),prompt=wholeEventPrompt(base,mode,status);
  async function apply(){if(!review)return;setBusy(true);try{const fresh=prepareWholeEventImport(base,text,mode,knownIds,categories);if(await onApply(fresh.document))onClose();}catch(e){setError(e instanceof Error?e.message:"Check the import file.");}finally{setBusy(false);}}
  return <StudioDialog title={mode==="create"?"Create event by script":"Update event by script"} container={container} onClose={onClose} onApply={review?()=>void apply():undefined} applyLabel={busy?"Applying…":mode==="create"?"Create private draft":"Apply to draft"} disabled={busy}>
    <EsportsSelect label="Event template" value={status} options={[{value:"upcoming",label:"Upcoming"},{value:"ongoing",label:"Ongoing"},{value:"completed",label:"Past / completed"}]} onValueChange={v=>{setStatus(v as StudioDocument["status"]);setReview(null);setText("");}}/>
    <p>Download the prompt and JSON template. Give them to your AI with the source links or screenshots, then import its JSON. Images can be added later.</p>
    <div className={s.actions}><button type="button" onClick={()=>downloadStudioFile(`${base.event.game}-${mode}-${status}-script.json`,JSON.stringify({prompt,template:JSON.parse(template)},null,2),"application/json")}>Download script</button><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(prompt+"\n\nTEMPLATE\n"+template);notify.success("Prompt and template copied.");}catch{notify.error("Copy the text below instead.");}}}>Copy prompt & template</button></div>
    <details><summary>Prompt & template text</summary><textarea readOnly rows={8} value={prompt+"\n\n"+template}/></details>
    <label className={s.note}>Import script<input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>15*1024*1024){setError("Use an event file smaller than 15 MB.");return;}setText(await file.text());setReview(null);}}/></label>
    <label className={s.note}>Event JSON<textarea rows={10} value={text} spellCheck={false} onChange={e=>{setText(e.target.value);setReview(null);}}/></label>
    {text.trim()&&<fieldset className={s.importCategories}><legend>Choose what to import</legend><p>Only selected categories will change. Related teams, stages or matches must already exist, or be selected too.</p><div className={s.actions}><button type="button" onClick={()=>{setCategories(allWholeEventCategories);setReview(null);}}>Select all</button><button type="button" onClick={()=>{setCategories(mode==="create"?["details"]:[]);setReview(null);}}>Clear selection</button></div><div className={s.fields}>{allWholeEventCategories.map(key=><label className={s.check} key={key}><input type="checkbox" checked={categories.includes(key)} disabled={mode==="create"&&key==="details"} onChange={e=>{setCategories(old=>e.target.checked?[...old,key]:old.filter(k=>k!==key));setReview(null);}}/>{wholeEventCategories[key]}</label>)}</div></fieldset>}
    <button type="button" disabled={!text.trim()||!categories.length||busy} onClick={()=>{try{setReview(prepareWholeEventImport(base,text,mode,knownIds));setError("");}catch(e){const message=e instanceof Error?e.message:"Check the import file.";setReview(null);setError(message);notify.error(message);}}}>Validate & preview</button>
    {error&&<p role="alert" className={s.importError}>{error}</p>}{review&&<section aria-label="Full event import preview"><h3>{review.document.event.name}</h3><p>Importing: {categories.map(key=>wholeEventCategories[key]).join(" · ")}</p><p>{review.document.status} · {review.document.event.archive!.teams.length} teams · {review.document.event.archive!.stages.length} stages · {review.document.matches.length} matches</p><ul>{review.changes.map((c,i)=><li key={i}>{c.label}: {c.before} → {c.after}</li>)}</ul><p>Publication is a separate action. Review the private draft before publishing.</p></section>}
  </StudioDialog>;
}
