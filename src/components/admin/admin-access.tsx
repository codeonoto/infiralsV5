"use client";
import Image from "next/image";
import Link from "next/link";
import {notify} from "@/components/ui/site-toaster";
import {useEffect,useState} from "react";
import {ArrowClockwiseIcon,MagnifyingGlassIcon,ShieldCheckIcon,UsersThreeIcon,PlusIcon,XIcon} from "@phosphor-icons/react";
import type {AdminMember} from "@/lib/admin/access";
import {esportsGames} from "@/lib/esports/types";
import {AdminBadge,AdminButton,AdminEmpty,AdminField,AdminPanel} from "./admin-ui";
import s from "./admin-access.module.css";

const roles=[{id:"member",label:"Remove access"},{id:"coowner",label:"Coowner"},{id:"admin",label:"Admin"},{id:"game_editor",label:"Game Editor"},{id:"article_editor",label:"Article Contributor"}];
function AccessRow({member,editable,reload,adding=false}:{member:AdminMember;editable:boolean;reload:()=>Promise<void>;adding?:boolean}){
  const [role,setRole]=useState(adding?"article_editor":member.role),[games,setGames]=useState(member.gameIds),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const changed=role!==member.role||JSON.stringify([...games].sort())!==JSON.stringify([...member.gameIds].sort());
  async function save(){
    if(!editable||!changed)return;
    setBusy(true);setMessage("");
    try{
      const response=await fetch("/api/admin/esports",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"access",account:member.id,role:role==="member"?"revoke":role,gameIds:role==="game_editor"?games:[]})});
      const result=await response.json();if(!response.ok)throw Error(result.error??"The role could not be updated.");
      await reload();notify.success(adding?"Person added.":"Role updated.");
    }catch(error){setMessage(error instanceof Error?error.message:"The role could not be updated. Try again.");}finally{setBusy(false);}
  }
  return <div className={s.member}><div className={s.identity}><Image src={member.avatar} width={43} height={43} alt="" unoptimized/><div><strong>{member.name}</strong><span>@{member.username}</span><a href={member.email?`mailto:${member.email}`:undefined}>{member.email??"No email on this account"}</a></div></div><div className={s.role}><AdminBadge tone={member.role==="owner"?"accent":member.role==="member"?"neutral":"success"} dot>{member.role==="owner"?"Owner":member.role==="member"?"Not added":roles.find(row=>row.id===member.role)?.label??"Event Editor"}</AdminBadge>{editable&&<AdminField label={`Role for ${member.username}`}><select value={role} onChange={event=>{setRole(event.target.value);setMessage("");}} disabled={busy}>{member.role==="editor"&&<option value="editor" disabled>Event Editor</option>}{roles.filter(row=>!adding||row.id!=="member").map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></AdminField>}{!editable&&<small>{member.role==="owner"?"Protected owner account":"View only"}</small>}</div><div className={s.scope}>{role==="game_editor"?<fieldset disabled={!editable||busy}><legend>Assigned games</legend>{esportsGames.map(game=><label key={game.id}><input type="checkbox" checked={games.includes(game.id)} onChange={event=>setGames(old=>event.target.checked?[...old,game.id]:old.filter(id=>id!==game.id))}/>{game.label}</label>)}</fieldset>:<span>{role==="member"?"Community account":role==="article_editor"?"Own drafts and author profile · create and edit · no publish or delete":role==="editor"?`${member.eventIds.length} assigned events`:"All games & workspaces"}{role==="article_editor"&&<><br/><small>An author is linked automatically. Edit their name, gamertag and photo in <Link href="/admin/articles?section=creator">Creator Room</Link>.</small></>}</span>}</div><div className={s.save}>{editable&&<AdminButton variant="secondary" disabled={!changed||busy||role==="game_editor"&&!games.length} onClick={()=>{void save();}}>{busy?"Saving…":adding?"Add access":"Save role"}</AdminButton>}{message&&<p role="status">{message}</p>}</div></div>;
}

export function AdminAccess({role}:{role:string}){
  const [members,setMembers]=useState<AdminMember[]>([]),[actor,setActor]=useState(""),[loading,setLoading]=useState(true),[reloading,setReloading]=useState(false),[error,setError]=useState(""),[query,setQuery]=useState(""),[adding,setAdding]=useState(false),[lookup,setLookup]=useState(""),[finding,setFinding]=useState(false),[candidate,setCandidate]=useState<AdminMember|null>(null),[findMessage,setFindMessage]=useState("");
  async function load(signal?:AbortSignal){
    try{const response=await fetch("/api/admin/members",{cache:"no-store",signal});const value=await response.json();if(!response.ok)throw Error(value.error);if(!signal?.aborted){setMembers(value.members);setActor(value.actor);setError("");}}
    catch(error){if(!signal?.aborted)setError(error instanceof Error?error.message:"Access directory unavailable.");}finally{if(!signal?.aborted)setLoading(false);}
  }
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/admin/members",{cache:"no-store",signal:controller.signal}).then(async response=>{const value=await response.json();if(!response.ok)throw Error(value.error);return value;}).then(value=>{if(!controller.signal.aborted){setMembers(value.members);setActor(value.actor);setError("");setLoading(false);}}).catch(error=>{if(!controller.signal.aborted){setError(error instanceof Error?error.message:"Access directory unavailable.");setLoading(false);}});
    return()=>controller.abort();
  },[]);
  async function findAccount(){
    if(!lookup.trim()||finding)return;setFinding(true);setCandidate(null);setFindMessage("");
    try{const response=await fetch("/api/admin/members?candidate="+encodeURIComponent(lookup.trim()),{cache:"no-store"});const value=await response.json();if(!response.ok)throw Error(value.error);setCandidate(value.members[0]??null);if(!value.members.length)setFindMessage("No unassigned account found. Check the email or username.");}catch(error){setFindMessage(error instanceof Error?error.message:"Account lookup failed.");}finally{setFinding(false);}
  }
  async function reloadDirectory(){
    if(reloading)return;
    setReloading(true);
    try{await load();}finally{setReloading(false);}
  }
  const visible=members.filter(member=>member.role!=="member"&&
    (member.name+" "+member.username+" "+(member.email??"")+" "+member.role).toLowerCase().includes(query.toLowerCase()));
  const categories=[{id:"owner",label:"Owners"},{id:"coowner",label:"Coowners"},{id:"admin",label:"Admins"},{id:"game_editor",label:"Game editors"},{id:"article_editor",label:"Article editors"},{id:"editor",label:"Event editors"}];
  const actions=<div className={s.actions}><AdminButton variant="secondary" icon={ArrowClockwiseIcon} disabled={loading||reloading} aria-busy={reloading} onClick={()=>{void reloadDirectory();}}>{reloading?"Reloading…":"Reload"}</AdminButton>{role==="owner"&&<AdminButton icon={adding?XIcon:PlusIcon} onClick={()=>{setAdding(old=>!old);setCandidate(null);setLookup("");setFindMessage("");}}>{adding?"Close":"Add person"}</AdminButton>}</div>;
  return <div className={s.root}>
    <AdminPanel title="Workspace access" icon={UsersThreeIcon} action={actions} className={s.directory}>
    <div className={s.directoryTop}><div className={s.summary}><span><strong>{loading||error?"—":members.length}</strong>people with access</span><AdminBadge tone={role==="owner"?"accent":"neutral"}>{role==="owner"?"Owner controls":"Read-only access"}</AdminBadge></div><label className={s.search}><MagnifyingGlassIcon size={17} aria-hidden="true"/><input aria-label="Search assigned people" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Name, email or role…"/></label></div>
    <p className={s.permissionNote}>Only owners can change workspace roles.</p>
    {adding&&role==="owner"&&<AdminPanel title="Add person"><form className={s.addForm} onSubmit={event=>{event.preventDefault();void findAccount();}}><AdminField label="Email or username"><input value={lookup} onChange={event=>setLookup(event.target.value)} placeholder="Find an existing account…" maxLength={254} required/></AdminField><AdminButton type="submit" variant="secondary" disabled={finding||!lookup.trim()} icon={MagnifyingGlassIcon}>{finding?"Finding…":"Find account"}</AdminButton></form>{findMessage&&<p className={s.findMessage} role="status">{findMessage}</p>}{candidate&&<div className={s.cards}><AccessRow key={candidate.id} member={candidate} editable adding reload={async()=>{await load();setAdding(false);setCandidate(null);}}/></div>}</AdminPanel>}
    {loading?<p role="status" className={s.loading}>Loading access…</p>:error?<AdminPanel title="Workspace access"><AdminEmpty title="Access directory unavailable" detail={error}/></AdminPanel>:visible.length?categories.map(category=>{const people=visible.filter(member=>member.role===category.id);return people.length?<section className={s.category} key={category.id} aria-label={category.label}><header><ShieldCheckIcon size={20} aria-hidden="true"/><h2>{category.label}</h2><AdminBadge>{people.length}</AdminBadge></header><div className={s.cards}>{people.map(member=><AccessRow key={member.id+"-"+member.role+"-"+member.gameIds.join()} member={member} editable={role==="owner"&&member.role!=="owner"&&member.id!==actor} reload={()=>load()}/>)}</div></section>:null;}):<AdminPanel title="Workspace access"><AdminEmpty title="No assigned people match" detail="Try another name, email or role."/></AdminPanel>}
    </AdminPanel>
  </div>;
}
