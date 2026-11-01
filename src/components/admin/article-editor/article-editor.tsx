"use client";

import {useContext,useState,useRef,useEffect,useCallback,useMemo,type CSSProperties} from "react";
import {AlertDialog,Dialog} from "radix-ui";
import {XIcon,NotePencilIcon,PlusIcon,TrashIcon,ImageIcon,TextAlignLeftIcon,StackIcon,LinkIcon,CheckCircleIcon,ArrowRightIcon,ArrowLeftIcon,ArrowSquareOutIcon,PaletteIcon,CalendarBlankIcon,WarningCircleIcon,TimerIcon,ArrowCounterClockwiseIcon,ArrowClockwiseIcon} from "@phosphor-icons/react";
import {articleKinds,topicAccent,articleCompletion,normalizeEditorArticle,sameEditorArticle,patchEditorArticle,validSource,autoUpdateStamp,istInput,type CompletionIssue,type EditorArticle,type EditorCatalog,type EditorTopic} from "@/lib/admin/article-editor-model";
import {editorWordCount,readingMinutesFromWords} from "@/lib/content/reading-time";
import type {WorkspaceIssue} from "../use-article-workspace";
import type {RoomArticle} from "@/lib/admin/article-room";
import {AdminAppearanceContext} from "../use-admin-appearance";
import {adminSans,adminMono} from "../admin-fonts";
import {AdminBadge,AdminButton,AdminEmpty,AdminField,AdminPanel,AdminProgress} from "../admin-ui";
import {AdminSelect,AdminCheckbox,AdminDatePicker,AdminTimePicker,AdminSwitch} from "../admin-controls";
import {notify} from "@/components/ui/site-toaster";
import {BannerEditor} from "./banner-editor";
import {CoverImage} from "./cover-image";
import {SectionsEditor} from "./sections-editor";
import {ArticleSchedule} from "./article-schedule";
import {ArticleUploadContext} from "./upload-state";
import b from "./blocks/blocks.module.css";
import s from "./editor.module.css";

const reviewTabLabels:Record<CompletionIssue["tab"],string>={details:"Article details",cover:"Cover & frames",sections:"Sections",sources:"Sources & related",related:"Related articles",publish:"Publishing"};
const reviewTabOrder=(["details","cover","sections","sources","related"] as const);
function calendarDate(value:string){
  const [year,month,day]=value.split("-").map(Number);
  return year&&month&&day?new Date(year,month-1,day,12):undefined;
}
function dateInput(value:Date|undefined){
  return value?`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`:"";
}
function withDefaultPublishDate(article:EditorArticle){
  const normalized=normalizeEditorArticle(article);
  if(normalized.publishedAt)return normalized;
  const now=istInput(new Date().toISOString());
  return {...normalized,publishedAt:now,coverageDate:normalized.kind==="news"&&(!normalized.coverageDate||normalized.coverageFollowsPublish!==false)?now.slice(0,10):normalized.coverageDate};
}

export function ArticleEditor({initial,publishedArticle,catalog,topics,articles,onClose,onApply,onPublish,onRemove,lockedAuthor}:{initial:EditorArticle;publishedArticle?:EditorArticle;catalog:EditorCatalog;topics:EditorTopic[];articles:RoomArticle[];onClose:()=>void;onApply:(article:EditorArticle,silent?:boolean)=>Promise<void>;lockedAuthor?:string;onPublish?:(article:EditorArticle,force?:boolean)=>Promise<void>;onRemove?:(id:string)=>Promise<void>}){
  const body=useRef<HTMLDivElement>(null);
  const parentAppearance=useContext(AdminAppearanceContext);
  const appearance={...parentAppearance,style:{...parentAppearance.style,"--admin-popover-layer":140,"--admin-control-font-size":"14px","--admin-control-surface":"var(--admin-input,var(--admin-surface))"} as CSSProperties};
  const [baseline,setBaseline]=useState(()=>withDefaultPublishDate(structuredClone(initial)));
  const [draft,setDraft]=useState<EditorArticle>(()=>structuredClone(baseline));
  const [tab,setTab]=useState("details"),[search,setSearch]=useState("");
  const [publishIssues,setPublishIssues]=useState<WorkspaceIssue[]>([]);
  const [publishMessage,setPublishMessage]=useState("");
  const dirty=!sameEditorArticle(draft,baseline);
  const [saving,setSaving]=useState(false);
  const [saveState,setSaveState]=useState<"idle"|"saving"|"saved"|"error">("idle");
  const [autosaveEnabled,setAutosaveEnabled]=useState(false);
  const [confirmPublish,setConfirmPublish]=useState(false);
  const [confirmRemove,setConfirmRemove]=useState(false);
  const [removeBusy,setRemoveBusy]=useState(false);
  const removing=useRef(false);
  const publishing=useRef(false);
  const savingRef=useRef(false);
  const draftRef=useRef(draft),baselineRef=useRef(baseline);
  const undoRef=useRef<EditorArticle[]>([]),redoRef=useRef<EditorArticle[]>([]);
  const [historyCounts,setHistoryCounts]=useState({undo:0,redo:0});
  const autosaveTimer=useRef<number|null>(null);
  const lastHistoryPush=useRef(0);
  const [uploads,setUploads]=useState(0);
  const reportUpload=useCallback((busy:boolean)=>setUploads(count=>Math.max(0,count+(busy?1:-1))),[]);
  const [previewing,setPreviewing]=useState(false);

  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);

  useEffect(()=>{draftRef.current=draft;},[draft]);
  useEffect(()=>{baselineRef.current=baseline;},[baseline]);

  function record(next:EditorArticle){
    const now=Date.now();
    if(now-lastHistoryPush.current>700){
      undoRef.current.push(structuredClone(draftRef.current));
      if(undoRef.current.length>60)undoRef.current.shift();
    }
    lastHistoryPush.current=now;
    redoRef.current=[];
    draftRef.current=next;
    setDraft(next);
    setHistoryCounts({undo:undoRef.current.length,redo:0});
  }

  function patch(fields:Partial<EditorArticle>){record(autoUpdateStamp(patchEditorArticle(draftRef.current,fields)));if(publishIssues.length)setPublishIssues([]);}

  function undo(){
    if(!undoRef.current.length)return;
    const previous=undoRef.current.pop()!;
    redoRef.current.push(structuredClone(draftRef.current));
    draftRef.current=previous;setDraft(previous);setHistoryCounts({undo:undoRef.current.length,redo:redoRef.current.length});
  }

  function redo(){
    if(!redoRef.current.length)return;
    const next=redoRef.current.pop()!;
    undoRef.current.push(structuredClone(draftRef.current));
    draftRef.current=next;setDraft(next);setHistoryCounts({undo:undoRef.current.length,redo:redoRef.current.length});
  }

  useEffect(()=>{
    const onKeyDown=(event:KeyboardEvent)=>{
      if(!(event.metaKey||event.ctrlKey))return;
      const target=event.target as HTMLElement|null;
      if(target?.closest("input,textarea,select,[contenteditable='true']"))return;
      const key=event.key.toLowerCase();
      if(key==="z"&&!event.shiftKey){event.preventDefault();undo();}
      else if((key==="z"&&event.shiftKey)||key==="y"){event.preventDefault();redo();}
    };
    window.addEventListener("keydown",onKeyDown);
    return()=>window.removeEventListener("keydown",onKeyDown);
  },[]);

  const saveNow=useCallback(async(silent=false)=>{
    if(autosaveTimer.current!==null){window.clearTimeout(autosaveTimer.current);autosaveTimer.current=null;}
    if(savingRef.current||publishing.current)return false;
    const snapshot=structuredClone(draftRef.current);
    if(sameEditorArticle(snapshot,baselineRef.current)){setSaveState("saved");return true;}
    savingRef.current=true;setSaving(true);setSaveState("saving");
    try{
      await onApply(snapshot,silent);
      const next=normalizeEditorArticle(snapshot);
      baselineRef.current=next;setBaseline(next);
      setSaveState("saved");
      return true;
    }catch{
      setSaveState("error");
      return false;
    }finally{savingRef.current=false;setSaving(false);}
  },[onApply]);

  useEffect(()=>{
    if(!autosaveEnabled||!dirty||uploads>0||publishing.current||removing.current||confirmRemove)return;
    if(autosaveTimer.current!==null)window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current=window.setTimeout(()=>{void saveNow(true);},1200);
    return()=>{if(autosaveTimer.current!==null){window.clearTimeout(autosaveTimer.current);autosaveTimer.current=null;}};
  },[draft,dirty,uploads,autosaveEnabled,confirmRemove,saveNow]);

  function close(){if(removing.current)return;if(saving||uploads)return;if(dirty){void saveNow(true).then(ok=>{if(ok)onClose();});return;}onClose();}

  async function removeArticle(){
    if(removeBusy||saving||uploads)return;
    removing.current=true;
    if(autosaveTimer.current!==null){window.clearTimeout(autosaveTimer.current);autosaveTimer.current=null;}
    setRemoveBusy(true);
    const exists=articles.some(row=>row.id===initial.id);
    try{
      if(exists&&onRemove)await onRemove(initial.id);
      onClose();
    }catch{
      removing.current=false;
      setRemoveBusy(false);
      setConfirmRemove(false);
    }
  }

  function changeTab(id:string){setTab(id);body.current?.scrollTo({top:0});}

  function jumpToIssueTab(id?:string){if(!id)return;changeTab(id==="related"?"sources":id);}

  async function openPreview(){
    if(previewing||uploads)return;
    const target=window.open("about:blank","_blank");
    if(!target){notify.error("Allow pop-ups for this site to open the preview.");return;}
    target.opener=null;setPreviewing(true);
    try{
      const response=await fetch("/api/admin/articles/preview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(draft)});
      const result=await response.json();
      if(!response.ok||typeof result.url!=="string"||!result.url.startsWith("/article-preview/"))throw Error(result.error||"The preview could not be prepared.");
      target.location.replace(result.url);
    }catch(error){target.close();notify.error(error instanceof Error?error.message:"The preview could not be prepared.");}
    finally{setPreviewing(false);}
  }

  const publishedBaseline=useMemo(()=>publishedArticle?normalizeEditorArticle(publishedArticle):undefined,[publishedArticle]);
  const completion=articleCompletion(draft,publishedBaseline);
  const autoMinutes=readingMinutesFromWords(editorWordCount(draft));
  const [updatedDate,updatedTime="00:00"]=(draft.updatedAt??"").split("T");
  const canUndo=historyCounts.undo>0,canRedo=historyCounts.redo>0;
  const options=topics.filter(topic=>topic.kind===draft.kind);
  const authors=Array.from(new Set([...catalog.authors,...(draft.author?[draft.author]:[])]));
  const tabs=[{id:"details",label:"Article details",description:"Headline, author & topic",ready:completion.details},{id:"cover",label:"Cover & frames",description:"Banner and card placement",ready:completion.cover},{id:"sections",label:"Sections",description:"Article outline & content",ready:completion.sections},{id:"sources",label:"Sources & related articles",description:"Sources and related reading",ready:completion.sources&&completion.related},{id:"publish",label:onPublish?"Review & publish":"Review",description:onPublish?"Final review and publishing":"Final draft review",ready:completion.review}];
  
  const issueGroups=reviewTabOrder.map(id=>({id,label:reviewTabLabels[id],items:completion.issues.filter(issue=>issue.tab===id)})).filter(group=>group.items.length>0);
  const validSourceCount=draft.sources.filter(validSource).length;

  async function publish(force=false){
    if(!onPublish||publishing.current||saving||uploads||completion.published)return;
    if(completion.issues.length&&!force){setConfirmPublish(true);return;}
    publishing.current=true;setSaving(true);setPublishIssues([]);setPublishMessage("");
    try{await onPublish(draft,force);onClose();}
    catch(error){
      setConfirmPublish(false);
      const issues=(error as {issues?:WorkspaceIssue[]}).issues;
      if(Array.isArray(issues)&&issues.length){setPublishIssues(issues);setPublishMessage(error instanceof Error?error.message:"The article could not be published.");setTab("publish");body.current?.scrollTo({top:0});}
    }
    finally{publishing.current=false;setSaving(false);}
  }

  const step=tabs.findIndex(item=>item.id===tab);
  const related=articles.filter(row=>!!row.path&&row.id!==draft.id&&(!search||`${row.title} ${row.topic}`.toLowerCase().includes(search.toLowerCase())));
  const saveLabel=saveState==="saving"?"Saving...":saveState==="error"?"Save failed":dirty?"Unsaved changes":saveState==="saved"?"Saved":autosaveEnabled?"Autosave on":"Autosave off";

  return <AdminAppearanceContext.Provider value={appearance}><ArticleUploadContext.Provider value={reportUpload}><Dialog.Root open onOpenChange={open=>{if(!open)close();}}><Dialog.Portal><Dialog.Overlay className={s.overlay}/><Dialog.Content className={`${adminSans.variable} ${adminMono.variable} ${s.dialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} onPointerDownOutside={event=>event.preventDefault()} onInteractOutside={event=>event.preventDefault()}>
    <header className={s.dialogHeader}><span className={s.editorMark}><NotePencilIcon size={24} weight="duotone" aria-hidden="true"/></span><div><Dialog.Title>{articles.some(row=>row.id===initial.id)?"Edit article":"New article"}</Dialog.Title><Dialog.Description>Article Room <span aria-hidden="true">/</span> {draft.title||"Untitled article"}</Dialog.Description></div><div className={s.headerActions}><span className={s.headerAutosave}><AdminSwitch label="Autosave" checked={autosaveEnabled} onChange={setAutosaveEnabled}/></span><span className={s.headerSave} data-state={saveState} data-autosave={autosaveEnabled} aria-live="polite">{saveLabel}</span><AdminBadge tone="accent">{articleKinds[draft.kind]}</AdminBadge>{onRemove&&<AdminButton variant="ghost" icon={TrashIcon} onClick={()=>setConfirmRemove(true)} disabled={saving||uploads>0} aria-label="Remove article">Remove article</AdminButton>}<AdminButton variant="secondary" icon={ArrowSquareOutIcon} onClick={()=>void openPreview()} disabled={previewing||uploads>0} aria-busy={previewing}>{previewing?"Preparing...":"Preview article"}</AdminButton><AdminButton variant="ghost" icon={XIcon} onClick={close} aria-label="Close article editor"/></div></header>
    <div className={s.editorShell}>
      <aside className={s.editorSidebar}><div className={s.assemblyProgress}><div><strong>Article setup</strong><output>{completion.percent}%</output></div><AdminProgress value={completion.percent} label="Article setup completion"/><small>{completion.count} of 5 steps complete</small></div><nav aria-label="Article editor steps">{tabs.map((item,index)=><button type="button" key={item.id} aria-label={item.label} aria-current={tab===item.id?"step":undefined} onClick={()=>changeTab(item.id)}><span className={s.stepNumber} data-complete={item.ready}>{item.ready?<CheckCircleIcon size={20} weight="fill" aria-hidden="true"/>:index+1}</span><span><strong>{item.label}</strong></span></button>)}</nav></aside>
      <div key={tab} ref={body} className={`${s.dialogBody} ${s.stepContent}`}>
        {tab==="details"&&<>
          <div className={s.workspaceHeading}><div><h2>Article details</h2></div></div>
          <div className={s.detailsGrid}><div className={s.stack}>
            <AdminPanel title="Headline & introduction" icon={TextAlignLeftIcon}><div className={s.stack}><AdminField label="Article title"><input className={s.headlineInput} value={draft.title} onChange={event=>patch({title:event.target.value})} placeholder="Give your article a headline"/></AdminField><AdminField label="Summary"><textarea rows={4} value={draft.summary} onChange={event=>patch({summary:event.target.value})} placeholder="What should readers know before they start?"/></AdminField></div></AdminPanel>
            <button className={s.coverShortcut} type="button" onClick={()=>changeTab("cover")}><CoverImage image={draft.banner} frame="banner"/><span><ImageIcon size={20} aria-hidden="true"/><span><strong>{draft.banner?"Fine-tune your cover":"Add your article cover"}</strong></span><ArrowRightIcon size={18} aria-hidden="true"/></span></button>
            <AdminPanel title="Article color" icon={PaletteIcon}><div className={s.colorSettings}><span className={s.accentSwatch} style={{background:draft.accent}} aria-hidden="true"/><div><strong>{draft.customAccent?"Custom accent":"Topic accent"}</strong><small>{draft.accent}</small></div><input aria-label="Article accent color" type="color" value={draft.accent} disabled={!draft.customAccent} onChange={event=>patch({accent:event.target.value})}/></div><AdminCheckbox label="Use topic color" checked={!draft.customAccent} onChange={value=>patch({customAccent:value!==true,accent:value!==true?draft.accent:options.find(topic=>topic.id===draft.topic)?.accent??topicAccent(draft.topic)})}/></AdminPanel>
          </div><div className={s.stack}>
            <AdminPanel title="Article settings" icon={NotePencilIcon}><div className={s.stack}><AdminSelect label="Content type" value={draft.kind} options={Object.entries(articleKinds).map(([value,label])=>({value,label}))} onChange={value=>{const kind=value as EditorArticle["kind"],topic=topics.find(topic=>topic.kind===kind&&topic.id===draft.topic);patch({kind,topic:topic?.id??"",accent:draft.customAccent?draft.accent:topic?.accent??topicAccent("")});}}/><AdminSelect label="Topic" value={draft.topic} placeholder="Choose a topic" options={options.map(topic=>({value:topic.id,label:topic.label}))} onChange={value=>{const topic=options.find(item=>item.id===value);patch({topic:value,accent:draft.customAccent?draft.accent:topic?.accent??topicAccent(value)});}}/><AdminSelect label="Author" disabled={!!lockedAuthor} value={lockedAuthor??draft.author} placeholder="Choose an existing author" options={authors.map(name=>({value:name,label:name}))} onChange={author=>patch({author})}/></div></AdminPanel>
            <AdminPanel title="Reading time & last updated" icon={TimerIcon}><div className={s.stack}>
              <AdminField label="Reading time (minutes)"><input type="number" min={1} max={120} step={1} value={draft.readingMinutes??""} placeholder={`Automatic (${autoMinutes} min)`} onChange={event=>patch({readingMinutes:event.target.value===""?undefined:Number(event.target.value)})}/><small className={s.help}>Leave empty to calculate from the article. Current automatic estimate: {autoMinutes} min.</small></AdminField>
              <AdminCheckbox label="Update the date automatically when I edit" checked={draft.updatedAtAuto!==false} onChange={value=>patch({updatedAtAuto:value===true})}/>
              <div className={s.updatedFields} aria-disabled={draft.updatedAtAuto!==false}>
                <AdminDatePicker label="Last updated date (IST)" value={calendarDate(updatedDate)} disabled={draft.updatedAtAuto!==false} onChange={value=>{if(value)patch({updatedAt:`${dateInput(value)}T${updatedTime||"00:00"}`,updatedAtAuto:false});}}/>
                <AdminTimePicker label="Last updated time (IST)" value={updatedTime||"00:00"} minuteStep={1} disabled={draft.updatedAtAuto!==false} onChange={value=>{if(updatedDate)patch({updatedAt:`${updatedDate}T${value}`,updatedAtAuto:false});}}/>
              </div>
              <small className={s.help}>{draft.updatedAtAuto!==false?`Automatic - ${draft.updatedAt?`${draft.updatedAt.replace("T"," ")} IST`:"stamps with your next edit"}`:"Fixed date; turn automatic back on to follow edits."}</small>
            </div></AdminPanel>
            <AdminPanel title="Article date" icon={CalendarBlankIcon}><ArticleSchedule article={draft} onChange={patch}/></AdminPanel>
          </div></div>
        </>}
        {tab==="cover"&&<BannerEditor image={draft.banner} onChange={banner=>patch({banner})} media={catalog.media} title={draft.title}/>}
        {tab==="sections"&&<SectionsEditor rows={draft.sections} onChange={sections=>patch({sections})} media={catalog.media} articles={articles} sources={draft.sources} kind={draft.kind} accent={draft.accent} articleId={draft.id}/>}
        {tab==="sources"&&<>
          <div className={s.workspaceHeading}><div><h2>Sources & related articles</h2></div></div>
          <div className={s.stack}>
            
            <div className={s.detailsGrid}>
              <AdminPanel title="Sources" icon={LinkIcon} action={<div className={s.actions}><AdminBadge tone={draft.sources.length&&validSourceCount===draft.sources.length?"success":"warning"}>{validSourceCount}/{draft.sources.length} ready</AdminBadge><AdminButton variant="secondary" icon={PlusIcon} onClick={()=>patch({sources:[...draft.sources,{id:crypto.randomUUID(),title:"",url:"",publisher:""}]})}>Add source</AdminButton></div>}>
                <div className={s.stack}>
                  <p className={s.help}>In article text, cite each factual claim with <strong>[^1]</strong>, <strong>[^2]</strong> and so on, matching the source order below. AI imports must include at least one citation when sources are present.</p>
                  {!draft.sources.length&&<AdminEmpty title="Add your first source" detail="Link the original material that supports your article. At least one source is required." icon={LinkIcon}/>}
                  {draft.sources.map((source,index)=>{const ready=validSource(source);return <div className={s.sourceCard} key={source.id}><header><strong>Source {index+1}</strong>{ready?<AdminBadge tone="success">Ready</AdminBadge>:<AdminBadge tone="warning">Incomplete</AdminBadge>}<AdminButton variant="ghost" icon={TrashIcon} aria-label={`Remove source ${index+1}`} onClick={()=>patch({sources:draft.sources.filter(item=>item.id!==source.id)})}/></header>{([['title','Source title'],['url','Source URL'],['publisher','Publisher']] as const).map(([key,label])=><AdminField key={key} label={label}><input type={key==="url"?"url":"text"} aria-invalid={key==="url"&&!ready&&!!source.url.trim()?"true":undefined} value={source[key]} onChange={event=>patch({sources:draft.sources.map(item=>item.id===source.id?{...item,[key]:event.target.value}:item)})} placeholder={key==="url"?"https://example.com":undefined}/></AdminField>)}{!ready&&(source.title.trim()||source.url.trim()||source.publisher.trim())&&<p className={s.fieldError} role="status">Add a title and a complete http(s) URL for source {index+1}.</p>}</div>;})}
                  {!draft.sources.length&&<p className={s.help}>At least one source is required before publishing.</p>}
                </div>
              </AdminPanel>
              <AdminPanel title="Related articles" icon={StackIcon} detail={<AdminBadge tone={draft.relatedIds.length?"success":"warning"}>{draft.relatedIds.length}/3 selected</AdminBadge>}><div className={s.stack}><AdminField label="Search related articles"><input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Find an article..."/></AdminField>{!draft.relatedIds.length&&<p className={s.help}>Choose at least one related article - this is required before publishing.</p>}<div className={s.relatedChoices}>{related.map(row=><label key={row.id} className={s.relatedChoice}><input type="checkbox" checked={draft.relatedIds.includes(row.id)} disabled={!draft.relatedIds.includes(row.id)&&draft.relatedIds.length>=3} onChange={event=>patch({relatedIds:event.target.checked?[...draft.relatedIds,row.id]:draft.relatedIds.filter(id=>id!==row.id)})}/><CoverImage image={row.editor?.banner??null} frame="related"/><span><strong>{row.title}</strong><small>{row.kind} {'\u00b7'} {row.topic}</small></span></label>)}</div></div></AdminPanel>
            </div>
          </div>
        </>}
        {tab==="publish"&&!onPublish&&<AdminPanel title="Draft review" icon={CheckCircleIcon}><p className={s.help}>Save your draft for an owner to review and publish. Your author is linked to your account.</p></AdminPanel>}
        {tab==="publish"&&onPublish&&<>
          <div className={s.workspaceHeading}><div><h2>Review & publish</h2></div><AdminBadge tone={completion.issues.length?"warning":"success"}>{completion.issues.length?`${completion.issues.length} to review`:"All checks clear"}</AdminBadge></div>
          <div className={s.stack}>
            <AdminPanel title="Review checklist" icon={CheckCircleIcon} detail={<AdminBadge tone={completion.issues.length?"warning":"success"}>{completion.issues.length?`${completion.issues.length} to fix`:"All clear"}</AdminBadge>}>
              {completion.issues.length?<div className={s.reviewGroups}>{issueGroups.map(group=><section key={group.id} className={s.reviewGroup}><h3 className={s.reviewGroupHeading}><button type="button" onClick={()=>jumpToIssueTab(group.id)}>{group.label}<span>{group.items.length}<ArrowRightIcon size={14} aria-hidden="true"/></span></button></h3><ul className={s.reviewList}>{group.items.map(issue=><li key={issue.key}><button type="button" className={s.reviewIssueButton} aria-label={`Go to ${group.label} to fix: ${issue.label}`} onClick={()=>jumpToIssueTab(group.id)}><WarningCircleIcon size={15} aria-hidden="true"/><span>{issue.label}</span><ArrowRightIcon size={14} aria-hidden="true"/></button></li>)}</ul></section>)}</div>:<p className={s.help}>Every review step is complete. Publication still checks the saved topic, the publication time and that related articles are published.</p>}
            </AdminPanel><AdminPanel title={completion.published?"This version is published":publishedArticle?"Unpublished changes":"Ready for publication"} icon={CheckCircleIcon}><p className={s.help}>{completion.published?"Your current article matches the published version.":publishedArticle?"Save draft keeps these changes private. Publish article updates the live article.":"Save draft keeps your article private. Publish article makes this version available to readers."}</p><div className={s.reviewChecks}>{tabs.slice(0,4).map(item=><span key={item.id} data-ready={item.ready}><CheckCircleIcon size={16} aria-hidden="true"/>{item.label}</span>)}</div>{!completion.review&&<p className={s.help}>Some setup steps are incomplete. Publish article lets you review them and confirm force publish.</p>}</AdminPanel>
            <AdminPanel title={publishIssues.length?"The last publish attempt was blocked":"Publication status"} icon={WarningCircleIcon} detail={<AdminBadge tone={publishIssues.length||completion.issues.length?"warning":"success"}>{publishIssues.length?`${publishIssues.length} server issue${publishIssues.length===1?"":"s"}`:completion.issues.length?`${completion.issues.length} blocker${completion.issues.length===1?"":"s"}`:"Ready"}</AdminBadge>}>
              {publishIssues.length?<div className={s.stack}>{publishMessage&&<p className={s.help}>{publishMessage}</p>}<ul className={s.publishIssueList}>{publishIssues.map((issue,index)=><li key={`${issue.message}-${index}`}><button type="button" onClick={()=>jumpToIssueTab(issue.tab)}><WarningCircleIcon size={15} aria-hidden="true"/><span>{issue.message}</span>{issue.tab&&tabs.some(item=>item.id===issue.tab)&&<ArrowRightIcon size={14} aria-hidden="true"/>}</button></li>)}</ul></div>:<p className={s.help}>{completion.review?"Every review step is complete. Publishing still checks the saved topic, the publication time, published related articles and image alt text.":"Fix the review checklist above, then publish. Force publish is available if you accept the remaining review items."}</p>}
            </AdminPanel>
          </div>
        </>}
      </div>
    </div>
    <footer className={s.dialogFooter}><span className={s.footerStatus}>Draft changes stay private until published<span>Step {step+1} of {tabs.length}</span><span className={s.pendingDot} data-dirty={dirty} aria-label={dirty?"Pending changes":"Editing"}/></span><div className={s.actions}><AdminButton variant="ghost" icon={ArrowCounterClockwiseIcon} disabled={!canUndo} aria-label="Undo" onClick={undo}/><AdminButton variant="ghost" icon={ArrowClockwiseIcon} disabled={!canRedo} aria-label="Redo" onClick={redo}/>{step>0&&<AdminButton variant="ghost" icon={ArrowLeftIcon} onClick={()=>changeTab(tabs[step-1].id)}>Back</AdminButton>}<AdminButton variant={step===tabs.length-1?"primary":"secondary"} icon={CheckCircleIcon} disabled={saving||uploads>0} aria-busy={saving} onClick={()=>void saveNow()}>{saving?"Saving...":"Save draft"}</AdminButton>{step===tabs.length-1&&onPublish&&<AdminButton disabled={saving||uploads>0||completion.published} aria-busy={saving} onClick={()=>void publish()}>{completion.published?"Published":"Publish article"}</AdminButton>}{step<tabs.length-1&&<AdminButton icon={ArrowRightIcon} onClick={()=>changeTab(tabs[step+1].id)}>Continue</AdminButton>}</div></footer>
    <AlertDialog.Root open={confirmPublish} onOpenChange={open=>{if(!saving)setConfirmPublish(open);}}><AlertDialog.Portal><AlertDialog.Overlay className={`${s.overlay} ${s.forcePublishOverlay}`}/><AlertDialog.Content className={`${adminSans.variable} ${adminMono.variable} ${s.dialog} ${s.forcePublishDialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} onEscapeKeyDown={event=>{if(saving)event.preventDefault();}}>
      <AlertDialog.Title>Force publish this article?</AlertDialog.Title>
      <AlertDialog.Description>Force publish makes the current version live with these items still missing:</AlertDialog.Description>
      {completion.issues.length?<ul className={b.blockerList}>{completion.issues.map(issue=><li key={issue.key}><WarningCircleIcon size={15} aria-hidden="true"/><span>{issue.label}</span></li>)}</ul>:<p className={s.help}>The review steps are complete. Force publish still needs a valid publication date, a saved topic and published related articles.</p>}
      <p className={s.help}>Valid publication dates, a saved topic, published related links and image alt text are always required. Force publish cannot skip them.</p>
      <div className={s.actions}><AlertDialog.Cancel asChild><AdminButton variant="secondary" disabled={saving}>Keep editing</AdminButton></AlertDialog.Cancel><AdminButton disabled={saving||uploads>0} aria-busy={saving} onClick={()=>void publish(true)}>{saving?"Publishing...":"Force publish"}</AdminButton></div>
    </AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root>
    <AlertDialog.Root open={confirmRemove} onOpenChange={open=>{if(!removeBusy)setConfirmRemove(open);}}><AlertDialog.Portal><AlertDialog.Overlay className={`${s.overlay} ${s.forcePublishOverlay}`}/><AlertDialog.Content className={`${adminSans.variable} ${adminMono.variable} ${s.dialog} ${s.forcePublishDialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode}>
      <AlertDialog.Title>Remove this article?</AlertDialog.Title>
      <AlertDialog.Description><strong>{draft.title||"Untitled article"}</strong> will be removed and your current edits will not be saved as a draft. This cannot be undone.</AlertDialog.Description>
      <div className={s.actions}><AlertDialog.Cancel asChild><AdminButton variant="secondary" disabled={removeBusy}>Keep editing</AdminButton></AlertDialog.Cancel><AdminButton disabled={removeBusy||saving||uploads>0} aria-busy={removeBusy} onClick={()=>void removeArticle()}>{removeBusy?"Removing...":"Remove article"}</AdminButton></div>
    </AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root>
  </Dialog.Content></Dialog.Portal></Dialog.Root></ArticleUploadContext.Provider></AdminAppearanceContext.Provider>;
}



