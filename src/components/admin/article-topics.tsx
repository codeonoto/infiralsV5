"use client";

import {useContext,useRef,useState} from "react";
import {Dialog} from "radix-ui";
import {PlusIcon,TagIcon,PencilSimpleIcon,ArticleIcon,NewspaperIcon,BookOpenIcon,XIcon,CheckIcon,CaretLeftIcon,CaretRightIcon} from "@phosphor-icons/react";
import type {ArticleKind,EditorTopic} from "@/lib/admin/article-editor-model";
import type {RoomArticle} from "@/lib/admin/article-room";
import {AdminField,AdminButton} from "./admin-ui";
import {AdminAppearanceContext} from "./use-admin-appearance";
import {adminSans,adminMono} from "./admin-fonts";
import controls from "./admin-controls.module.css";
import s from "./article-topics.module.css";

const formats=[{kind:"blog",title:"Blogs",singular:"blog",icon:ArticleIcon},{kind:"news",title:"News",singular:"news",icon:NewspaperIcon},{kind:"guide",title:"Guides",singular:"guide",icon:BookOpenIcon}] as const;
type TopicEditor={kind:ArticleKind;topic?:EditorTopic};
export function ArticleTopics({topics,articles,disabled,onSave,onCreate}:{topics:EditorTopic[];articles:RoomArticle[];disabled:boolean;onSave:(topic:EditorTopic)=>Promise<void>;onCreate:(kind:ArticleKind)=>void}){
  const [editing,setEditing]=useState<TopicEditor|null>(null);
  const [topicPages,setTopicPages]=useState<Record<ArticleKind,number>>({blog:0,news:0,guide:0});
  const opener=useRef<HTMLElement|null>(null);
  function open(value:TopicEditor,button:HTMLButtonElement){opener.current=button;setEditing(value);}
  return <>
    <div className={s.rooms}>{formats.map(({kind,title,singular,icon:Icon})=>{
      const rows=articles.filter(row=>row.kind===kind),list=topics.filter(topic=>topic.kind===kind);
      const pageCount=Math.max(1,Math.ceil(list.length/6)),page=Math.min(topicPages[kind],pageCount-1),visibleTopics=list.slice(page*6,page*6+6);
      const published=rows.filter(row=>["published","correction"].includes(row.state)).length,drafts=rows.filter(row=>row.state==="draft").length;
      return <section key={kind} className={s.roomCard} aria-label={`${title} creator workspace`}>
        <header className={s.roomHeader}><span className={s.formatIcon}><Icon size={23} aria-hidden="true"/></span><h2>{title}</h2></header>
        <div className={s.counts}><span><strong>{drafts}</strong> drafts</span><span><strong>{published}</strong> published</span></div>
        <button className={s.newArticle} type="button" disabled={disabled} onClick={()=>onCreate(kind)}><span className={s.actionIcon}><PlusIcon size={21} aria-hidden="true"/></span><span><strong>New {singular}</strong><small>{drafts} drafts · {published} published</small></span><PlusIcon size={16} aria-hidden="true"/></button>
        <div className={s.topicCard}><header><TagIcon size={17} aria-hidden="true"/><h3>Topics</h3><span>{list.length}</span><button type="button" aria-label={`Add ${singular} topic`} disabled={disabled} onClick={event=>open({kind},event.currentTarget)}><PlusIcon size={17} aria-hidden="true"/></button></header>
          <div id={`creator-${kind}-topics`} className={s.topicGrid}>{visibleTopics.map(topic=>{
            const count=rows.filter(row=>row.topic.toLowerCase()===topic.id).length;
            return <button key={topic.id} className={s.topicTile} type="button" disabled={disabled} aria-label={`Edit ${title} topic ${topic.label}`} onClick={event=>open({kind,topic},event.currentTarget)}><span className={s.topicTileHeader}><i style={{background:topic.accent}} aria-hidden="true"/><PencilSimpleIcon size={14} aria-hidden="true"/></span><strong>{topic.label}</strong><small>{count} {count===1?"article":"articles"}</small></button>;
          })}</div>
          {pageCount>1&&<nav className={s.topicPagination} aria-label={`${title} topic pages`}><span aria-live="polite">{page*6+1}–{Math.min(page*6+6,list.length)} of {list.length}</span><button type="button" aria-label={`Previous ${singular} topics`} aria-controls={`creator-${kind}-topics`} disabled={page===0} onClick={()=>setTopicPages(current=>({...current,[kind]:page-1}))}><CaretLeftIcon size={16} aria-hidden="true"/></button><button type="button" aria-label={`Next ${singular} topics`} aria-controls={`creator-${kind}-topics`} disabled={page===pageCount-1} onClick={()=>setTopicPages(current=>({...current,[kind]:page+1}))}><CaretRightIcon size={16} aria-hidden="true"/></button></nav>}
          <button className={s.addTopic} type="button" disabled={disabled} onClick={event=>open({kind},event.currentTarget)}><PlusIcon size={15} aria-hidden="true"/>Add topic</button>
        </div>
      </section>;
    })}</div>
    {editing&&<TopicDialog key={`${editing.kind}:${editing.topic?.id??"new"}`} initial={editing} topics={topics} onSave={onSave} onClose={()=>setEditing(null)} onReturnFocus={()=>opener.current?.focus()}/>}
  </>;
}

function TopicDialog({initial,topics,onSave,onClose,onReturnFocus}:{initial:TopicEditor;topics:EditorTopic[];onSave:(topic:EditorTopic)=>Promise<void>;onClose:()=>void;onReturnFocus:()=>void}){
  const appearance=useContext(AdminAppearanceContext);
  const [name,setName]=useState(initial.topic?.label??""),[accent,setAccent]=useState(initial.topic?.accent??"#255b56"),[saving,setSaving]=useState(false),[error,setError]=useState("");
  const format=formats.find(row=>row.kind===initial.kind)!;
  const changed=!initial.topic||name.trim()!==initial.topic.label||accent!==initial.topic.accent;
  async function save(){
    const label=name.trim(),id=initial.topic?.id??label.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    if(!id||!label){setError("Enter a topic name using English letters or numbers.");return;}
    if(!initial.topic&&topics.some(topic=>topic.kind===initial.kind&&topic.id===id)){setError("This topic already exists.");return;}
    setSaving(true);setError("");
    try{await onSave({id,label,kind:initial.kind,accent});onClose();}catch(error){setError(error instanceof Error?error.message:"The topic could not be saved.");}finally{setSaving(false);}
  }
  return <Dialog.Root open onOpenChange={open=>{if(!open&&!saving)onClose();}}><Dialog.Portal><Dialog.Overlay className={controls.overlay}/><Dialog.Content className={`${adminSans.variable} ${adminMono.variable} ${controls.dialog} ${s.topicDialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} aria-describedby={undefined} onPointerDownOutside={event=>event.preventDefault()} onCloseAutoFocus={event=>{event.preventDefault();onReturnFocus();}}>
    <Dialog.Title className={controls.dialogTitle}>{initial.topic?"Edit":"Add"} {format.singular} topic</Dialog.Title><Dialog.Close className={controls.close} disabled={saving} aria-label="Close topic editor"><XIcon size={18} aria-hidden="true"/></Dialog.Close>
    <form className={s.topicForm} onSubmit={event=>{event.preventDefault();void save();}}><AdminField label="Topic name"><input required maxLength={60} autoFocus value={name} disabled={saving} onChange={event=>setName(event.target.value)}/></AdminField><AdminField label="Topic color"><span className={s.colorControl}><input type="color" aria-label="Topic color" value={accent} disabled={saving} onChange={event=>setAccent(event.target.value)}/><span>{accent.toUpperCase()}</span></span></AdminField>{error&&<p role="alert" className={s.error}>{error}</p>}<div className={s.dialogActions}><AdminButton variant="ghost" disabled={saving} onClick={onClose}>Cancel</AdminButton><AdminButton type="submit" icon={initial.topic?CheckIcon:PlusIcon} disabled={saving||!changed} aria-busy={saving}>{saving?"Saving…":initial.topic?"Save topic":"Add topic"}</AdminButton></div></form>
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
