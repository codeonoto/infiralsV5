/* eslint-disable @next/next/no-img-element -- Local author photo previews support data URLs. */
"use client";

import Link from "next/link";
import {useContext,useRef,useState} from "react";
import {Dialog} from "radix-ui";
import {PlusIcon,PencilSimpleIcon,XIcon,UsersIcon,MagnifyingGlassIcon} from "@phosphor-icons/react";
import type {AdminMember} from "@/lib/admin/access";
import type {WorkspaceCommand} from "@/lib/admin/article-workspace";
import {authorIdentityKeys,authorLabel,framingStyle,type EditorAuthor,type EditorImage} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField,AdminPanel} from "./admin-ui";
import {AdminAppearanceContext} from "./use-admin-appearance";
import {adminSans,adminMono} from "./admin-fonts";
import {ImageField} from "./article-editor/image-field";
import controls from "./admin-controls.module.css";
import s from "./article-authors.module.css";

export function AuthorAvatar({author}:{author:EditorAuthor}){return <span className={s.smallAvatar} aria-hidden="true">{author.photo?<img src={author.photo.src} alt="" style={framingStyle(author.photo,"card")}/>:author.name.slice(0,1)}</span>;}

type AccountLink=Extract<WorkspaceCommand,{action:"author"}>["accountLink"];
type SaveAuthor=(author:EditorAuthor,accountLink?:AccountLink)=>Promise<void>;

export function ArticleAuthors({authors,media,disabled,onSave,canAdd=true,canManageAccess=false}:{authors:EditorAuthor[];media:EditorImage[];disabled:boolean;onSave:SaveAuthor;canAdd?:boolean;canManageAccess?:boolean}){
  const [editing,setEditing]=useState<EditorAuthor|null>(null);
  const opener=useRef<HTMLButtonElement|null>(null);
  function open(author:EditorAuthor,button:HTMLButtonElement){opener.current=button;setEditing(author);}
  return <AdminPanel title="Authors" icon={UsersIcon} action={canAdd?<AdminButton icon={PlusIcon} disabled={disabled} onClick={event=>open({id:`author:${crypto.randomUUID()}`,sourceName:"",name:"",gamertag:"",title:"",bio:"",photo:null},event.currentTarget)}>Add author</AdminButton>:undefined}>
    <div className={s.authors}>{authors.map(author=><div key={author.id} className={s.author}><span className={s.avatar}>{author.photo?<img src={author.photo.src} alt="" style={framingStyle(author.photo,"card")}/>:author.name.slice(0,1)}</span><span><strong>{author.username?<Link href={`/u/${encodeURIComponent(author.username)}`}>{authorLabel(author)}</Link>:authorLabel(author)}</strong>{author.username&&<small>@{author.username}</small>}<small>{author.username?(author.accountRole==="article_editor"?"Article Contributor":author.accountRole==="member"?"Profile linked · no workspace access":"Profile linked"):"No account linked"}</small></span><button type="button" className={s.editAuthor} disabled={disabled} aria-label={`Edit author ${authorLabel(author)}`} onClick={event=>open(author,event.currentTarget)}><PencilSimpleIcon size={17} aria-hidden="true"/></button></div>)}</div>
    {editing&&<AuthorDialog key={editing.id} initial={editing} authors={authors} media={media} onSave={onSave} canManageAccess={canManageAccess} onClose={()=>setEditing(null)} onReturnFocus={()=>opener.current?.focus()}/>}
  </AdminPanel>;
}

function AuthorDialog({initial,authors,media,onSave,onClose,onReturnFocus,canManageAccess}:{initial:EditorAuthor;authors:EditorAuthor[];media:EditorImage[];onSave:SaveAuthor;onClose:()=>void;onReturnFocus:()=>void;canManageAccess:boolean}){
  const appearance=useContext(AdminAppearanceContext);
  const [draft,setDraft]=useState(initial),[saving,setSaving]=useState(false),[uploading,setUploading]=useState(false),[error,setError]=useState("");
  const [lookup,setLookup]=useState(""),[finding,setFinding]=useState(false),[candidate,setCandidate]=useState<AdminMember|null>(null),[lookupError,setLookupError]=useState(""),[access,setAccess]=useState<"keep"|"grant"|"revoke">("keep");
  const accountId=initial.accountId??candidate?.id;
  const accountRole=initial.accountRole??candidate?.role;
  const canChangeRole=!!accountId&&(!accountRole||["member","article_editor"].includes(accountRole));
  const busy=saving||uploading||finding;
  const changed=JSON.stringify(draft)!==JSON.stringify(initial)||!!candidate||access!=="keep";
  function patch(fields:Partial<EditorAuthor>){setDraft(current=>({...current,...fields}));}
  async function findAccount(){
    if(!lookup.trim()||busy)return;
    setFinding(true);setCandidate(null);setLookupError("");setAccess("keep");
    try{
      const response=await fetch("/api/admin/members?includeAssigned=true&candidate="+encodeURIComponent(lookup.trim()),{cache:"no-store"});
      const value=await response.json();if(!response.ok)throw Error(value.error||"The account could not be found.");
      const person=value.members?.[0] as AdminMember|undefined;
      if(!person)throw Error("No account found. Check the email or username and try again.");
      if(authors.some(author=>author.id!==initial.id&&author.accountId===person.id))throw Error("This account already has an author. Edit that author instead.");
      setCandidate(person);
      if(person.role==="member")setAccess("grant");
      if(!draft.name.trim())patch({name:person.name,photo:{src:person.avatar,alt:person.name,caption:"",credit:""}});
    }catch(error){setLookupError(error instanceof Error?error.message:"Account lookup failed.");}finally{setFinding(false);}
  }
  async function save(){
    if(busy)return;
    const author={...draft,name:draft.name.trim(),gamertag:draft.gamertag.trim(),title:draft.title.trim(),bio:draft.bio.trim()};
    if(!author.name){setError("Enter the author's name.");return;}
    if(authors.some(row=>row.id!==author.id&&authorIdentityKeys(row).includes(authorLabel(author).toLowerCase()))){setError("An author with this name and gamertag already exists.");return;}
    setSaving(true);setError("");
    try{await onSave(author,canManageAccess&&accountId&&(candidate||access!=="keep")?{userId:accountId,access}:undefined);onClose();}catch(error){setError(error instanceof Error?error.message:"The author could not be saved.");}finally{setSaving(false);}
  }
  return <Dialog.Root open onOpenChange={open=>{if(!open&&!busy)onClose();}}><Dialog.Portal><Dialog.Overlay className={controls.overlay}/><Dialog.Content className={`${adminSans.variable} ${adminMono.variable} ${controls.dialog} ${s.dialog}`} data-mode={appearance.mode} style={{...appearance.style,colorScheme:appearance.mode}} aria-describedby={undefined} onPointerDownOutside={event=>event.preventDefault()} onCloseAutoFocus={event=>{event.preventDefault();onReturnFocus();}}>
    <Dialog.Title className={controls.dialogTitle}>{initial.sourceName||authors.some(row=>row.id===initial.id)?"Edit author":"Add author"}</Dialog.Title><Dialog.Close className={controls.close} disabled={busy} aria-label="Close author editor"><XIcon size={18} aria-hidden="true"/></Dialog.Close>
    <form onSubmit={event=>{event.preventDefault();void save();}}><fieldset disabled={saving||finding} className={s.form}><div className={s.photoEditor}><div className={s.photoPreview}><span className={s.portrait}>{draft.photo?<img src={draft.photo.src} alt={draft.photo.alt||draft.name||"Author photo preview"} style={framingStyle(draft.photo,"card")}/>:<UsersIcon size={42} aria-hidden="true"/>}</span><strong>{draft.name?authorLabel(draft):"Author photo"}</strong></div><ImageField label="Profile photo" value={draft.photo} onChange={photo=>patch({photo})} media={media} compact placement="portrait" placementLabel={draft.name?authorLabel(draft):"Author"} onBusyChange={setUploading}/></div><div className={s.fields}>{(initial.username||candidate)?<div className={s.linkedProfile}><span className={s.avatar}>{candidate?<img src={candidate.avatar} alt=""/>:draft.photo?<img src={draft.photo.src} alt="" style={framingStyle(draft.photo,"card")}/>:draft.name.slice(0,1)}</span><span><strong>{candidate?.name||draft.name}</strong><Link href={"/u/"+encodeURIComponent(initial.username||candidate!.username)}>@{initial.username||candidate?.username}</Link>{draft.gamertag&&<small>{draft.gamertag}</small>}</span>{candidate&&<button type="button" className={s.editAuthor} aria-label="Choose another account" onClick={()=>{setCandidate(null);setAccess("keep");}}><XIcon size={17} aria-hidden="true"/></button>}</div>:canManageAccess?<div className={s.accountLookup}><AdminField label="Link an existing account"><input value={lookup} onChange={event=>{setLookup(event.target.value);setLookupError("");}} maxLength={254} placeholder="Email or username" onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();void findAccount();}}}/></AdminField><AdminButton variant="secondary" icon={MagnifyingGlassIcon} disabled={busy||!lookup.trim()} onClick={()=>{void findAccount();}}>{finding?"Finding…":"Find account"}</AdminButton><small>Link a profile to this author and choose their Article Room access.</small>{lookupError&&<p className={s.error} role="alert">{lookupError}</p>}</div>:<p className={s.help}>No account linked.</p>}
    {canManageAccess&&accountId&&(canChangeRole?<AdminField label="Article Room access"><select value={access} onChange={event=>setAccess(event.target.value as typeof access)}><option value="keep">{accountRole==="article_editor"?"Keep contributor access":"Keep current access"}</option><option value="grant">Allow own articles and author profile</option>{accountRole==="article_editor"&&<option value="revoke">Remove Article Room access</option>}</select><small>Contributors can create and edit their own drafts, name, gamertag and photo. Publishing and deletion stay with the editorial team.</small></AdminField>:<p className={s.help}>This account has a {accountRole} role. <Link href="/admin?section=access">Manage access &amp; roles</Link></p>)}
    {!canManageAccess&&<p className={s.help}>Edit the author name, gamertag and photo here. The linked account stays the same.</p>}<AdminField label="Name"><input autoFocus required maxLength={150} value={draft.name} onChange={event=>patch({name:event.target.value})}/></AdminField><AdminField label="Gamertag"><input maxLength={100} value={draft.gamertag} onChange={event=>patch({gamertag:event.target.value})}/></AdminField></div></fieldset>{error&&<p role="alert" className={s.error}>{error}</p>}<footer className={s.actions}><AdminButton variant="ghost" disabled={busy} onClick={onClose}>Cancel</AdminButton><AdminButton type="submit" disabled={busy||!changed||!draft.name.trim()} aria-busy={busy}>{saving?"Saving…":uploading?"Preparing photo…":"Save author"}</AdminButton></footer></form>
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
