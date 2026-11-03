/* eslint-disable @next/next/no-img-element -- Local author photo previews support data URLs. */
"use client";

import Link from "next/link";
import {useContext,useRef,useState} from "react";
import {Dialog} from "radix-ui";
import {PlusIcon,PencilSimpleIcon,XIcon,UsersIcon} from "@phosphor-icons/react";
import {authorIdentityKeys,authorLabel,framingStyle,type EditorAuthor,type EditorImage} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField,AdminPanel} from "./admin-ui";
import {AdminAppearanceContext} from "./use-admin-appearance";
import {adminSans,adminMono} from "./admin-fonts";
import {ImageField} from "./article-editor/image-field";
import controls from "./admin-controls.module.css";
import s from "./article-authors.module.css";

export function AuthorAvatar({author}:{author:EditorAuthor}){return <span className={s.smallAvatar} aria-hidden="true">{author.photo?<img src={author.photo.src} alt="" style={framingStyle(author.photo,"card")}/>:author.name.slice(0,1)}</span>;}

export function ArticleAuthors({authors,media,disabled,onSave,canAdd=true}:{authors:EditorAuthor[];media:EditorImage[];disabled:boolean;onSave:(author:EditorAuthor)=>Promise<void>;canAdd?:boolean}){
  const [editing,setEditing]=useState<EditorAuthor|null>(null);
  const opener=useRef<HTMLButtonElement|null>(null);
  function open(author:EditorAuthor,button:HTMLButtonElement){opener.current=button;setEditing(author);}
  return <AdminPanel title="Authors" icon={UsersIcon} action={canAdd?<AdminButton icon={PlusIcon} disabled={disabled} onClick={event=>open({id:`author:${crypto.randomUUID()}`,sourceName:"",name:"",gamertag:"",title:"",bio:"",photo:null},event.currentTarget)}>Add author</AdminButton>:undefined}>
    <div className={s.authors}>{authors.map(author=><div key={author.id} className={s.author}><span className={s.avatar}>{author.photo?<img src={author.photo.src} alt="" style={framingStyle(author.photo,"card")}/>:author.name.slice(0,1)}</span><span><strong>{author.username?<Link href={`/u/${encodeURIComponent(author.username)}`}>{authorLabel(author)}</Link>:authorLabel(author)}</strong>{author.username&&<small>@{author.username}</small>}<small>Linked ID: {author.accountId||"Not linked"}</small></span><button type="button" className={s.editAuthor} disabled={disabled} aria-label={`Edit author ${authorLabel(author)}`} onClick={event=>open(author,event.currentTarget)}><PencilSimpleIcon size={17} aria-hidden="true"/></button></div>)}</div>
    {editing&&<AuthorDialog key={editing.id} initial={editing} authors={authors} media={media} onSave={onSave} onClose={()=>setEditing(null)} onReturnFocus={()=>opener.current?.focus()}/>}
  </AdminPanel>;
}

function AuthorDialog({initial,authors,media,onSave,onClose,onReturnFocus}:{initial:EditorAuthor;authors:EditorAuthor[];media:EditorImage[];onSave:(author:EditorAuthor)=>Promise<void>;onClose:()=>void;onReturnFocus:()=>void}){
  const appearance=useContext(AdminAppearanceContext);
  const [draft,setDraft]=useState(initial),[saving,setSaving]=useState(false),[uploading,setUploading]=useState(false),[error,setError]=useState("");
  const busy=saving||uploading;
  const changed=JSON.stringify(draft)!==JSON.stringify(initial);
  function patch(fields:Partial<EditorAuthor>){setDraft(current=>({...current,...fields}));}
  async function save(){
    if(busy)return;
    const author={...draft,name:draft.name.trim(),gamertag:draft.gamertag.trim(),title:draft.title.trim(),bio:draft.bio.trim()};
    if(!author.name){setError("Enter the author's name.");return;}
    if(authors.some(row=>row.id!==author.id&&authorIdentityKeys(row).includes(authorLabel(author).toLowerCase()))){setError("An author with this name and gamertag already exists.");return;}
    setSaving(true);setError("");
    try{await onSave(author);onClose();}catch(error){setError(error instanceof Error?error.message:"The author could not be saved.");}finally{setSaving(false);}
  }
  return <Dialog.Root open onOpenChange={open=>{if(!open&&!busy)onClose();}}><Dialog.Portal><Dialog.Overlay className={controls.overlay}/><Dialog.Content className={`${adminSans.variable} ${adminMono.variable} ${controls.dialog} ${s.dialog}`} data-mode={appearance.mode} style={{...appearance.style,colorScheme:appearance.mode}} aria-describedby={undefined} onPointerDownOutside={event=>event.preventDefault()} onCloseAutoFocus={event=>{event.preventDefault();onReturnFocus();}}>
    <Dialog.Title className={controls.dialogTitle}>{initial.sourceName||authors.some(row=>row.id===initial.id)?"Edit author":"Add author"}</Dialog.Title><Dialog.Close className={controls.close} disabled={busy} aria-label="Close author editor"><XIcon size={18} aria-hidden="true"/></Dialog.Close>
    <form onSubmit={event=>{event.preventDefault();void save();}}><fieldset disabled={saving} className={s.form}><div className={s.photoEditor}><div className={s.photoPreview}><span className={s.portrait}>{draft.photo?<img src={draft.photo.src} alt={draft.photo.alt||draft.name||"Author photo preview"} style={framingStyle(draft.photo,"card")}/>:<UsersIcon size={42} aria-hidden="true"/>}</span><strong>{draft.name?authorLabel(draft):"Author photo"}</strong></div><ImageField label="Profile photo" value={draft.photo} onChange={photo=>patch({photo})} media={media} compact placement="portrait" placementLabel={draft.name?authorLabel(draft):"Author"} onBusyChange={setUploading}/></div><div className={s.fields}><AdminField label="Linked account ID"><input readOnly value={initial.accountId||"Not linked"}/></AdminField>{initial.username&&<AdminField label="Linked profile"><input readOnly value={`@${initial.username}`}/></AdminField>}<AdminField label="Name"><input autoFocus required maxLength={150} value={draft.name} onChange={event=>patch({name:event.target.value})}/></AdminField><AdminField label="Gamertag"><input maxLength={100} value={draft.gamertag} onChange={event=>patch({gamertag:event.target.value})}/></AdminField></div></fieldset>{error&&<p role="alert" className={s.error}>{error}</p>}<footer className={s.actions}><AdminButton variant="ghost" disabled={busy} onClick={onClose}>Cancel</AdminButton><AdminButton type="submit" disabled={busy||!changed||!draft.name.trim()} aria-busy={busy}>{saving?"Saving…":uploading?"Preparing photo…":"Save author"}</AdminButton></footer></form>
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
