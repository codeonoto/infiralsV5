"use client";

import {useContext,useRef,useState} from "react";
import {Dialog} from "radix-ui";
import {PencilSimpleIcon,FileCodeIcon,DownloadSimpleIcon,UploadSimpleIcon,ArrowRightIcon,XIcon,ArrowLeftIcon,CheckCircleIcon} from "@phosphor-icons/react";
import {articleImportLimit,articleImportTemplate,parseArticleImport} from "@/lib/admin/article-import";
import {newEditorArticle,type ArticleKind,type EditorArticle,type EditorTopic} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "./admin-ui";
import {AdminSelect} from "./admin-controls";
import {AdminAppearanceContext} from "./use-admin-appearance";
import {adminSans,adminMono} from "./admin-fonts";
import controls from "./admin-controls.module.css";
import s from "./article-create.module.css";

export function ArticleCreate({initialKind,topics,onClose,onContinue,onReturnFocus}:{initialKind:ArticleKind;topics:EditorTopic[];onClose:()=>void;onContinue:(article:EditorArticle)=>void;onReturnFocus:()=>void}){
  const parentAppearance=useContext(AdminAppearanceContext);
  const appearance={...parentAppearance,style:{...parentAppearance.style,"--admin-popover-layer":140}};
  const [kind,setKind]=useState(initialKind),[mode,setMode]=useState<"choose"|"import">("choose");
  const [text,setText]=useState(""),[error,setError]=useState(""),[reading,setReading]=useState(false),[review,setReview]=useState<EditorArticle|null>(null);
  const input=useRef<HTMLInputElement>(null),continuing=useRef(false),readSequence=useRef(0);
  function proceed(article:EditorArticle){continuing.current=true;onContinue(article);}
  function update(value:string){readSequence.current++;setText(value);setReview(null);setError("");setReading(false);}
  async function read(file:File|undefined){
    if(!file)return;
    const sequence=++readSequence.current;setReview(null);setError("");setText("");setReading(false);if(input.current)input.current.value="";
    if(file.size>articleImportLimit){setError("Choose a JSON file smaller than 2 MB.");return;}
    if(!file.name.toLowerCase().endsWith(".json")){setError("Choose the filled .json template.");return;}
    setReading(true);
    try{const value=await file.text();if(sequence===readSequence.current)setText(value);}catch{if(sequence===readSequence.current)setError("The file could not be read. Try uploading it again.");}finally{if(sequence===readSequence.current)setReading(false);if(input.current)input.current.value="";}
  }
  function download(){
    const blob=new Blob([JSON.stringify(articleImportTemplate(kind,topics),null,2)+"\n"],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=`infirals-${kind}-template.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function validate(){try{setReview(parseArticleImport(text,topics));setError("");}catch(error){setReview(null);setError(error instanceof Error?error.message:"The import could not be read.");}}
  const totalSections=(article:EditorArticle)=>{let count=0;const visit=(rows:EditorArticle["sections"])=>{for(const row of rows){count++;visit(row.children);}};visit(article.sections);return count;};
  return <AdminAppearanceContext.Provider value={appearance}><Dialog.Root open onOpenChange={open=>{if(!open)onClose();}}><Dialog.Portal><Dialog.Overlay className={controls.overlay}/><Dialog.Content className={`${adminSans.variable} ${adminMono.variable} ${controls.dialog} ${s.dialog}`} data-mode={appearance.mode} style={{...appearance.style,colorScheme:appearance.mode}} aria-describedby={undefined} onPointerDownOutside={event=>event.preventDefault()} onCloseAutoFocus={event=>{event.preventDefault();if(!continuing.current)onReturnFocus();}}>
    <Dialog.Title className={controls.dialogTitle}>{mode==="choose"?"New article":"Import article script"}</Dialog.Title><Dialog.Close className={controls.close} aria-label="Close new article"><XIcon size={18} aria-hidden="true"/></Dialog.Close>
    {mode==="choose"?<div className={s.content}><AdminSelect label="Article type" value={kind} onChange={value=>setKind(value as ArticleKind)} options={[{value:"blog",label:"Blog"},{value:"news",label:"News"},{value:"guide",label:"Guide"}]}/><div className={s.choices}><button type="button" onClick={()=>proceed(newEditorArticle(kind))}><PencilSimpleIcon size={26} aria-hidden="true"/><strong>Add manually</strong><span>Start with an empty article.</span><ArrowRightIcon size={18} aria-hidden="true"/></button><button type="button" onClick={()=>setMode("import")}><FileCodeIcon size={26} aria-hidden="true"/><strong>Import script</strong><span>Use the AI template to bring in article text.</span><ArrowRightIcon size={18} aria-hidden="true"/></button></div></div>:<div className={s.content}>
      <div className={s.template}><div><strong>1. Download the template</strong><p>Attach it to your AI with your article brief. Ask for the completed JSON file. Select author and images manually after import.</p></div><div className={s.templateActions}><AdminSelect label="Template type" value={kind} onChange={value=>setKind(value as ArticleKind)} options={[{value:"blog",label:"Blog"},{value:"news",label:"News"},{value:"guide",label:"Guide"}]}/><AdminButton variant="secondary" icon={DownloadSimpleIcon} onClick={download}>Download template</AdminButton></div></div>
      <div className={s.importArea} onDragOver={event=>{if(event.dataTransfer.types.includes("Files"))event.preventDefault();}} onDrop={event=>{event.preventDefault();void read(event.dataTransfer.files[0]);}}><div className={s.uploadHeading}><strong>2. Upload or paste the result</strong><AdminButton variant="secondary" icon={UploadSimpleIcon} disabled={reading} onClick={()=>input.current?.click()}>{reading?"Reading…":"Upload JSON"}</AdminButton></div><input hidden ref={input} type="file" accept=".json,application/json" aria-label="Upload article JSON" onChange={event=>void read(event.target.files?.[0])}/><AdminField label="Article JSON"><textarea spellCheck={false} rows={8} value={text} disabled={reading} onChange={event=>update(event.target.value)} placeholder="Paste the completed JSON here, or drop its file into this box."/></AdminField><small>JSON only · up to 2 MB · import creates a new unsaved draft</small></div>
      {error&&<p className={s.error} role="alert">{error}</p>}
      {review&&<section className={s.review} aria-label="Import review"><strong><CheckCircleIcon size={19} aria-hidden="true"/>Ready to review in the editor</strong><h2>{review.title}</h2><p>{review.summary}</p><div><span>{review.kind} · {topics.find(topic=>topic.kind===review.kind&&topic.id===review.topic)?.label}</span><span>{totalSections(review)} sections</span><span>{review.sources.length} sources</span><span>{review.publishedAt?`Publication: ${review.publishedAt.replace("T"," ")} IST`:"Publication date: choose in editor"}</span></div><p>Author and images are empty. Add them in the editor before completing your article.</p></section>}
      <footer className={s.actions}><AdminButton variant="ghost" icon={ArrowLeftIcon} onClick={()=>setMode("choose")}>Back</AdminButton>{review?<AdminButton icon={ArrowRightIcon} onClick={()=>proceed(review)}>Open in editor</AdminButton>:<AdminButton icon={CheckCircleIcon} disabled={reading||!text.trim()} onClick={validate}>Review import</AdminButton>}</footer>
    </div>}
  </Dialog.Content></Dialog.Portal></Dialog.Root></AdminAppearanceContext.Provider>;
}
