"use client";
import {useState} from "react";
import type {StudioDocument} from "@/lib/esports/studio-model";
import {matchCsv,prepareMatchCsv} from "@/lib/esports/studio-match-csv";
import {StudioDialog} from "./studio-dialog";
import {downloadStudioFile} from "./studio-match-editor";
import {notify} from "@/components/ui/site-toaster";
import s from "./studio.module.css";
export function StudioMatchCsv({document:d,edit,container}:{document:StudioDocument;edit:(fn:(d:StudioDocument)=>void)=>void;container:HTMLElement|null}){
  const [open,setOpen]=useState(false),[text,setText]=useState(""),[review,setReview]=useState<ReturnType<typeof prepareMatchCsv>|null>(null);
  return <><div className={s.actions}><button type="button" onClick={()=>downloadStudioFile(d.event.id+"-matches.csv",matchCsv(d),"text/csv")}>Export match CSV</button><button type="button" onClick={()=>setOpen(true)}>Import match CSV</button></div>{open&&<StudioDialog title="Import match CSV" container={container} onClose={()=>setOpen(false)} onApply={review?()=>{try{const next=prepareMatchCsv(d,text);edit(v=>Object.assign(v,next.document));setOpen(false);}catch(e){notify.error(e instanceof Error?e.message:"Check the CSV.");}}:undefined} applyLabel="Apply match corrections"><p>Edit the exported match rows. IDs stay unchanged; totals and public statistics recalculate from these records.</p><label>CSV file<input type="file" accept=".csv,text/csv" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>15*1024*1024){notify.error("Use a CSV smaller than 15 MB.");return;}setText(await f.text());setReview(null);}}/></label><label className={s.note}>CSV<textarea rows={10} value={text} onChange={e=>{setText(e.target.value);setReview(null);}}/></label><button type="button" onClick={()=>{try{setReview(prepareMatchCsv(d,text));}catch(e){setReview(null);notify.error(e instanceof Error?e.message:"Check the CSV.");}}}>Validate & preview</button>{review&&<p>{review.count} matches will be updated in this draft. Save and Publish separately.</p>}</StudioDialog>}</>;
}
