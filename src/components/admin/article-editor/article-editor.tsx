"use client";



import {useContext,useState,useRef,useEffect,useCallback,type CSSProperties} from "react";

import {AlertDialog,Dialog} from "radix-ui";

import {XIcon,NotePencilIcon,PlusIcon,TrashIcon,ImageIcon,TextAlignLeftIcon,StackIcon,LinkIcon,CheckCircleIcon,ArrowRightIcon,ArrowLeftIcon,ArrowSquareOutIcon,PaletteIcon,CalendarBlankIcon} from "@phosphor-icons/react";

import {articleKinds,topicAccent,articleCompletion,sameEditorArticle,patchEditorArticle,type EditorArticle,type EditorCatalog,type EditorTopic} from "@/lib/admin/article-editor-model";

import type {RoomArticle} from "@/lib/admin/article-room";

import {AdminAppearanceContext} from "../use-admin-appearance";

import {adminSans,adminMono} from "../admin-fonts";

import {AdminBadge,AdminButton,AdminEmpty,AdminField,AdminPanel,AdminProgress} from "../admin-ui";

import {AdminSelect,AdminCheckbox} from "../admin-controls";

import {notify} from "@/components/ui/site-toaster";

import {BannerEditor} from "./banner-editor";

import {CoverImage} from "./cover-image";

import {SectionsEditor} from "./sections-editor";

import {ArticleSchedule} from "./article-schedule";

import {ArticleUploadContext} from "./upload-state";
import s from "./editor.module.css";



export function ArticleEditor({initial,publishedArticle,catalog,topics,articles,onClose,onApply,onPublish}:{initial:EditorArticle;publishedArticle?:EditorArticle;catalog:EditorCatalog;topics:EditorTopic[];articles:RoomArticle[];onClose:()=>void;onApply:(article:EditorArticle)=>Promise<void>;onPublish:(article:EditorArticle,force?:boolean)=>Promise<void>}){

  const body=useRef<HTMLDivElement>(null);

  const parentAppearance=useContext(AdminAppearanceContext);

  const appearance={...parentAppearance,style:{...parentAppearance.style,"--admin-popover-layer":140,"--admin-control-font-size":"14px","--admin-control-surface":"var(--admin-input,var(--admin-surface))"} as CSSProperties};

  const [draft,setDraft]=useState(()=>structuredClone(initial)),[tab,setTab]=useState("details"),[search,setSearch]=useState("");

  const dirty=!sameEditorArticle(draft,initial);
  const [saving,setSaving]=useState(false);
  const [confirmPublish,setConfirmPublish]=useState(false);
  const publishing=useRef(false);
  const [uploads,setUploads]=useState(0);
  const reportUpload=useCallback((busy:boolean)=>setUploads(count=>Math.max(0,count+(busy?1:-1))),[]);
  const [previewing,setPreviewing]=useState(false);

  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);

  function patch(fields:Partial<EditorArticle>){setDraft(current=>patchEditorArticle(current,fields));}

  function close(){if(saving||uploads)return;if(!dirty||window.confirm("Discard unsaved changes?"))onClose();}

  function changeTab(id:string){setTab(id);body.current?.scrollTo({top:0});}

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

  const completion=articleCompletion(draft,publishedArticle);

  const options=topics.filter(topic=>topic.kind===draft.kind);

  const authors=Array.from(new Set([...catalog.authors,...(draft.author?[draft.author]:[])]));

  const tabs=[{id:"details",label:"Article details",description:"Headline, author & topic",ready:completion.details},{id:"cover",label:"Cover & frames",description:"Banner and card placement",ready:completion.cover},{id:"sections",label:"Sections",description:"Article outline & content",ready:completion.sections},{id:"sources",label:"Review & links",description:"Sources and related articles",ready:completion.review},{id:"publish",label:"Publish",description:"Publish the current version",ready:completion.published}];

  const incompleteSteps=tabs.slice(0,4).filter(item=>!item.ready);

  async function publish(force=false){
    if(publishing.current||saving||uploads||completion.published)return;
    if(incompleteSteps.length&&!force){setConfirmPublish(true);return;}
    publishing.current=true;setSaving(true);
    try{await onPublish(draft,force);onClose();}
    catch{setConfirmPublish(false);/* Keep the draft open; workspace reports the error. */}
    finally{publishing.current=false;setSaving(false);}
  }

  const step=tabs.findIndex(item=>item.id===tab);

  const related=articles.filter(row=>!!row.path&&row.id!==draft.id&&(!search||`${row.title} ${row.topic}`.toLowerCase().includes(search.toLowerCase())));

  return <AdminAppearanceContext.Provider value={appearance}><ArticleUploadContext.Provider value={reportUpload}><Dialog.Root open onOpenChange={open=>{if(!open)close();}}><Dialog.Portal><Dialog.Overlay className={s.overlay}/><Dialog.Content className={`${adminSans.variable} ${adminMono.variable} ${s.dialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} onPointerDownOutside={event=>event.preventDefault()} onInteractOutside={event=>event.preventDefault()}>

    <header className={s.dialogHeader}><span className={s.editorMark}><NotePencilIcon size={24} weight="duotone" aria-hidden="true"/></span><div><Dialog.Title>{articles.some(row=>row.id===initial.id)?"Edit article":"New article"}</Dialog.Title><Dialog.Description>Article Room <span aria-hidden="true">/</span> {draft.title||"Untitled article"}</Dialog.Description></div><div className={s.headerActions}><AdminBadge tone="accent">{articleKinds[draft.kind]}</AdminBadge><AdminButton variant="secondary" icon={ArrowSquareOutIcon} onClick={()=>void openPreview()} disabled={previewing||uploads>0} aria-busy={previewing}>{previewing?"Preparing…":"Preview article"}</AdminButton><AdminButton variant="ghost" icon={XIcon} onClick={close} aria-label="Close article editor"/></div></header>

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

            <AdminPanel title="Article settings" icon={NotePencilIcon}><div className={s.stack}><AdminSelect label="Content type" value={draft.kind} options={Object.entries(articleKinds).map(([value,label])=>({value,label}))} onChange={value=>{const kind=value as EditorArticle["kind"],topic=topics.find(topic=>topic.kind===kind&&topic.id===draft.topic);patch({kind,topic:topic?.id??"",accent:draft.customAccent?draft.accent:topic?.accent??topicAccent("")});}}/><AdminSelect label="Topic" value={draft.topic} placeholder="Choose a topic" options={options.map(topic=>({value:topic.id,label:topic.label}))} onChange={value=>{const topic=options.find(item=>item.id===value);patch({topic:value,accent:draft.customAccent?draft.accent:topic?.accent??topicAccent(value)});}}/><AdminSelect label="Author" value={draft.author} placeholder="Choose an existing author" options={authors.map(name=>({value:name,label:name}))} onChange={author=>patch({author})}/></div></AdminPanel>

            <AdminPanel title="Article date" icon={CalendarBlankIcon}><ArticleSchedule article={draft} onChange={patch}/></AdminPanel>

          </div></div>

        </>}

        {tab==="cover"&&<BannerEditor image={draft.banner} onChange={banner=>patch({banner})} media={catalog.media} title={draft.title}/>}

        {tab==="sections"&&<SectionsEditor rows={draft.sections} onChange={sections=>patch({sections})} media={catalog.media}/>}

        {tab==="sources"&&<><div className={s.workspaceHeading}><div><h2>Sources & related reading</h2></div></div><div className={s.detailsGrid}><AdminPanel title="Sources" icon={LinkIcon} action={<AdminButton variant="secondary" icon={PlusIcon} onClick={()=>patch({sources:[...draft.sources,{id:crypto.randomUUID(),title:"",url:"",publisher:""}]})}>Add source</AdminButton>}><div className={s.stack}>{!draft.sources.length&&<AdminEmpty title="Add your first source" detail="Link the original material that supports your article." icon={LinkIcon}/>}{draft.sources.map((source,index)=><div className={s.sourceCard} key={source.id}><header><strong>Source {index+1}</strong><AdminButton variant="ghost" icon={TrashIcon} aria-label={`Remove source ${index+1}`} onClick={()=>patch({sources:draft.sources.filter(item=>item.id!==source.id)})}/></header>{([['title','Source title'],['url','Source URL'],['publisher','Publisher']] as const).map(([key,label])=><AdminField key={key} label={label}><input type={key==="url"?"url":"text"} value={source[key]} onChange={event=>patch({sources:draft.sources.map(item=>item.id===source.id?{...item,[key]:event.target.value}:item)})} placeholder={key==="url"?"https://…":undefined}/></AdminField>)}</div>)}</div></AdminPanel><AdminPanel title="Related articles" icon={StackIcon} detail={<AdminBadge>{draft.relatedIds.length}/3 selected</AdminBadge>}><div className={s.stack}><AdminField label="Search related articles"><input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Find an article…"/></AdminField><div className={s.relatedChoices}>{related.map(row=><label key={row.id} className={s.relatedChoice}><input type="checkbox" checked={draft.relatedIds.includes(row.id)} disabled={!draft.relatedIds.includes(row.id)&&draft.relatedIds.length>=3} onChange={event=>patch({relatedIds:event.target.checked?[...draft.relatedIds,row.id]:draft.relatedIds.filter(id=>id!==row.id)})}/><CoverImage image={row.editor?.banner??null} frame="related"/><span><strong>{row.title||"Untitled article"}</strong><small>{row.kind} · {row.topic}</small></span></label>)}</div>{!related.length&&<p className={s.help}>No articles match this search.</p>}</div></AdminPanel></div></>}

        {tab==="publish"&&<><div className={s.workspaceHeading}><h2>{completion.published?"Published":"Publish article"}</h2></div><AdminPanel title={completion.published?"This version is published":publishedArticle?"Unpublished changes":"Ready for publication"} icon={CheckCircleIcon}><p className={s.help}>{completion.published?"Your current article matches the published version.":publishedArticle?"Save draft keeps these changes private. Publish article updates the live article.":"Save draft keeps your article private. Publish article makes this version available to readers."}</p><div className={s.reviewChecks}>{tabs.slice(0,4).map(item=><span key={item.id} data-ready={item.ready}><CheckCircleIcon size={16} aria-hidden="true"/>{item.label}</span>)}</div>{!completion.review&&<p className={s.help}>Some setup steps are incomplete. Publish article lets you review them and confirm force publish.</p>}</AdminPanel></>}

      </div>

    </div>

    <footer className={s.dialogFooter}><span>Draft changes stay private until published<span>Step {step+1} of {tabs.length}</span><span className={s.pendingDot} data-dirty={dirty} aria-label={dirty?"Pending changes":"Editing"}/></span><div className={s.actions}>{step>0&&<AdminButton variant="ghost" icon={ArrowLeftIcon} onClick={()=>changeTab(tabs[step-1].id)}>Back</AdminButton>}<AdminButton variant={step===tabs.length-1?"primary":"secondary"} icon={CheckCircleIcon} disabled={saving||uploads>0} aria-busy={saving} onClick={async()=>{setSaving(true);try{await onApply(draft);onClose();}catch{/* Keep unsaved fields open. */}finally{setSaving(false);}}}>{saving?"Saving…":"Save draft"}</AdminButton>{step===tabs.length-1&&<AdminButton disabled={saving||uploads>0||completion.published} aria-busy={saving} onClick={()=>void publish()}>{completion.published?"Published":"Publish article"}</AdminButton>}{step<tabs.length-1&&<AdminButton icon={ArrowRightIcon} onClick={()=>changeTab(tabs[step+1].id)}>Continue</AdminButton>}</div></footer>

    <AlertDialog.Root open={confirmPublish} onOpenChange={open=>{if(!saving)setConfirmPublish(open);}}><AlertDialog.Portal><AlertDialog.Overlay className={`${s.overlay} ${s.forcePublishOverlay}`}/><AlertDialog.Content className={`${adminSans.variable} ${adminMono.variable} ${s.dialog} ${s.forcePublishDialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} onEscapeKeyDown={event=>{if(saving)event.preventDefault();}}>
      <AlertDialog.Title>Force publish this article?</AlertDialog.Title>
      <AlertDialog.Description>These setup steps are incomplete. Force publish makes the current version live with those details missing.</AlertDialog.Description>
      <ul>{incompleteSteps.map(item=><li key={item.id}>{item.label}</li>)}</ul>
      <p className={s.help}>Valid publication dates, a saved topic and safe links are still required.</p>
      <div className={s.actions}><AlertDialog.Cancel asChild><AdminButton variant="secondary" disabled={saving}>Keep editing</AdminButton></AlertDialog.Cancel><AdminButton disabled={saving||uploads>0} aria-busy={saving} onClick={()=>void publish(true)}>{saving?"Publishing…":"Force publish"}</AdminButton></div>
    </AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root>
  </Dialog.Content></Dialog.Portal></Dialog.Root></ArticleUploadContext.Provider></AdminAppearanceContext.Provider>;

}









