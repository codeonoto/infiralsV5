"use client";
import { useState } from "react";
import { CopyIcon, DownloadSimpleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import type { StudioDocument } from "@/lib/esports/studio-model";
import { importNames, prepareStudioImport, studioImportPrompt, studioImportTemplate, type StudioImportKind } from "@/lib/esports/studio-import";
import { notify } from "@/components/ui/site-toaster";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioFilePicker } from "./studio-editor-ui";
import { downloadStudioFile } from "./studio-match-editor";
import { EsportsSelect } from "../esports-select";
import s from "./studio.module.css";

export function StudioImportButton({document:d,kinds,container,edit}:{document:StudioDocument;kinds:StudioImportKind[];container?:HTMLElement|null;edit:(fn:(d:StudioDocument)=>void)=>void}) {
  const [open,setOpen]=useState(false);
  return <><StudioEditorButton onClick={()=>setOpen(true)}><UploadSimpleIcon size={16} aria-hidden="true"/>Import script</StudioEditorButton>{open&&<ImportDialog document={d} kinds={kinds} container={container} edit={edit} onClose={()=>setOpen(false)}/>}</>;
}
function ImportDialog({document:d,kinds,container,edit,onClose}:{document:StudioDocument;kinds:StudioImportKind[];container?:HTMLElement|null;edit:(fn:(d:StudioDocument)=>void)=>void;onClose:()=>void}) {
  const [kind,setKind]=useState(kinds[0]),[stageId,setStageId]=useState(d.stageId),[text,setText]=useState(""),[error,setError]=useState("");
  const [review,setReview]=useState<ReturnType<typeof prepareStudioImport>|null>(null);
  const template=JSON.stringify(studioImportTemplate(d,kind,stageId),null,2),prompt=studioImportPrompt(d,kind,stageId);
  async function copy(value:string){try{await navigator.clipboard.writeText(value);notify.success("Copied.");}catch{notify.error("Clipboard unavailable. Select and copy the text below.");}}
  function preview(){try{setReview(prepareStudioImport(d,kind,text,stageId));setError("");}catch(e){setReview(null);setError(e instanceof Error?e.message:"Could not read this import.");}}
  return <StudioDialog title="Import script" container={container} onClose={onClose} onApply={review?()=>{edit(value=>Object.assign(value,review.document));notify.success("Import applied to the draft. Save this section to keep it.");onClose();}:preview} applyLabel={review?"Apply import to draft":"Validate & preview"} disabled={!text.trim()}>
    <div className={s.fields}><EsportsSelect label="Section" value={kind} options={kinds.map(value=>({value,label:importNames[value]}))} onValueChange={v=>{setKind(v as StudioImportKind);setReview(null);setText("");setError("");}}/><EsportsSelect label="Stage" value={stageId} options={d.event.archive!.stages.map(stage=>({value:stage.id,label:stage.name}))} onValueChange={v=>{setStageId(v);setReview(null);setText("");setError("");}}/></div>
    <p>Copy the prompt and template. Give your AI the source link or screenshots, then paste or upload its JSON file here. Check the preview before applying.</p>
    <div className={s.actions}><button type="button" onClick={()=>void copy(prompt)}><CopyIcon size={16}/>Copy prompt</button><button type="button" onClick={()=>void copy(template)}><CopyIcon size={16}/>Copy template</button><button type="button" onClick={()=>downloadStudioFile(`${d.event.id}-${kind}-template.json`,template,"application/json")}><DownloadSimpleIcon size={16}/>Download template</button></div>
    <details><summary>Prompt & template text</summary><textarea readOnly aria-label="AI import prompt" value={prompt} rows={7}/><textarea readOnly aria-label="JSON import template" value={template} rows={7}/></details>
    <StudioEditorCard title="Import JSON" actions={<StudioFilePicker label="Choose JSON" accept=".json,application/json" onFile={async file => {
      if (file.size > 2 * 1024 * 1024) { setError("Use an import smaller than 2 MB."); return; }
      try {
        setText(await file.text());
        setReview(null);
        setError("");
      } catch {
        setError("Could not read the JSON file.");
      }
    }}/>}>
      <StudioEditorField label="JSON content"><textarea value={text} onChange={e=>{setText(e.target.value);setReview(null);setError("");}} rows={10} spellCheck={false}/></StudioEditorField>
    </StudioEditorCard>
    {error&&<p className={s.importError} role="alert">{error}</p>}{review&&<section aria-label="Import preview"><h3>{review.changes.length} {review.changes.length===1?"change":"changes"}</h3><ul>{review.changes.map((change,i)=><li key={i}>{change}</li>)}</ul><p>Existing match IDs are updated in place. Applying changes affects this draft; publish separately when ready.</p></section>}
  </StudioDialog>;
}
