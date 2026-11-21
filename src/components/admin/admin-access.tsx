"use client";

import Image from "next/image";
import Link from "next/link";
import {AlertDialog} from "radix-ui";
import {useCallback,useContext,useEffect,useRef,useState} from "react";
import {ArrowClockwiseIcon,ClockCounterClockwiseIcon,MagnifyingGlassIcon,ShieldCheckIcon,UsersThreeIcon,PlusIcon,XIcon} from "@phosphor-icons/react";
import type {AccessHistoryEntry,AdminMember} from "@/lib/admin/access";
import {esportsGames} from "@/lib/esports/types";
import {notify} from "@/components/ui/site-toaster";
import {AdminBadge,AdminButton,AdminEmpty,AdminField,AdminPanel} from "./admin-ui";
import {BoardTable,TableHeader,TableColumn,TableBody,TableRow,TableCell} from "./board-table";
import {AdminAppearanceContext} from "./use-admin-appearance";
import {adminSans,adminMono} from "./admin-fonts";
import {formatDate} from "./admin-format";
import controls from "./admin-controls.module.css";
import s from "./admin-access.module.css";

const roles=[
  {id:"member",label:"Remove access"},{id:"coowner",label:"Coowner"},{id:"admin",label:"Admin"},
  {id:"game_editor",label:"Game Editor"},{id:"article_editor",label:"Article Contributor"},
];
const categories=[
  {id:"owner",label:"Owners"},{id:"coowner",label:"Coowners"},{id:"admin",label:"Admins"},
  {id:"game_editor",label:"Game editors"},{id:"article_editor",label:"Article contributors"},{id:"editor",label:"Event editors"},
];
const roleLabel=(role:string|null)=>role==="owner"?"Owner":role==="editor"?"Event Editor":!role||role==="member"?"No workspace access":roles.find(row=>row.id===role)?.label??role;
const sortedScope=(ids:string[])=>JSON.stringify([...ids].sort());
function scopeLabel(role:string|null,games:string[],events:string[]){
  if(!role||role==="member")return "Community account";
  if(role==="game_editor")return games.map(id=>esportsGames.find(game=>game.id===id)?.label??id).join(", ")||"No games assigned";
  if(role==="editor")return events.length?events.join(", "):"No events assigned";
  if(role==="article_editor")return "Own drafts and author profile";
  return "All games and workspaces";
}
function AccessSnapshot({role,games,events}:{role:string|null;games:string[];events:string[]}){
  return <div className={s.snapshot}><strong>{roleLabel(role)}</strong><span>{scopeLabel(role,games,events)}</span></div>;
}

function AccessRow({member,editable,onSaved,adding=false}:{member:AdminMember;editable:boolean;onSaved:()=>Promise<void>;adding?:boolean}){
  const [role,setRole]=useState(adding?"article_editor":member.role);
  const [games,setGames]=useState(member.gameIds);
  const [review,setReview]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [stale,setStale]=useState(false);
  const saving=useRef(false);
  const appearance=useContext(AdminAppearanceContext);
  const proposedGames=role==="game_editor"?games:[];
  const changed=role!==member.role||sortedScope(proposedGames)!==sortedScope(member.gameIds);
  const requiresRemoval=role==="article_editor"&&member.role!=="member"&&member.role!=="article_editor";
  const disabled=!changed||busy||stale||requiresRemoval||(role==="game_editor"&&!games.length);

  async function save(){
    if(!editable||disabled||!review||saving.current)return;
    saving.current=true;
    setBusy(true);
    setMessage("");
    try{
      const response=await fetch("/api/admin/esports",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        action:"access",account:member.id,role:role==="member"?"revoke":role,gameIds:proposedGames,
        expected:{role:member.role,gameIds:member.gameIds,eventIds:member.eventIds},
      })});
      const result=await response.json();
      if(!response.ok){
        if(result.code==="STALE_ACCESS")setStale(true);
        throw Error(result.error??"The role could not be updated.");
      }
      setReview(false);
      await onSaved();
      notify.success("Access updated.");
    }catch(error){
      setMessage(error instanceof Error?error.message:"The role could not be updated. Try again.");
    }finally{
      saving.current=false;
      setBusy(false);
    }
  }

  return <div className={s.member}>
    <div className={s.identity}>
      <Image src={member.avatar} width={43} height={43} alt="" unoptimized/>
      <div><strong>{member.name}</strong><span>@{member.username}</span>{member.email?<a href={`mailto:${member.email}`}>{member.email}</a>:<span>No email on this account</span>}</div>
    </div>
    <div className={s.role}>
      <AdminBadge tone={member.role==="owner"?"accent":member.role==="member"?"neutral":"success"} dot>{roleLabel(member.role)}</AdminBadge>
      {editable?<AdminField label={`Role for ${member.username}`}>
        <select value={role} onChange={event=>setRole(event.target.value)} disabled={busy}>
          {member.role==="editor"&&<option value="editor" disabled>Event Editor</option>}
          {roles.filter(row=>!adding||row.id!=="member").map(row=><option key={row.id} value={row.id}>{row.label}</option>)}
        </select>
      </AdminField>:<small>{member.role==="owner"?"Protected owner account":"View only"}</small>}
    </div>
    <div className={s.scope}>
      {role==="game_editor"?<fieldset disabled={!editable||busy}>
        <legend>Assigned games</legend>
        {esportsGames.map(game=><label key={game.id}><input type="checkbox" checked={games.includes(game.id)} onChange={event=>setGames(old=>event.target.checked?[...old,game.id]:old.filter(id=>id!==game.id))}/>{game.label}</label>)}
      </fieldset>:<span>{scopeLabel(role,games,member.eventIds)}
        {role==="article_editor"&&<><br/><small>Manage the linked author in <Link href="/admin/articles?section=creator">Creator Room</Link>.</small></>}
      </span>}
      {requiresRemoval&&<p className={s.help}>Remove the existing workspace role before assigning Article Contributor access.</p>}
      {stale&&<p className={s.help}>Reload the directory to review the current role.</p>}
    </div>
    {editable&&<div className={s.save}>
      <AlertDialog.Root open={review} onOpenChange={open=>{if(!saving.current){setReview(open);if(open)setMessage("");}}}>
        <AlertDialog.Trigger asChild><AdminButton variant="secondary" disabled={disabled}>Review change</AdminButton></AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className={`${controls.overlay} ${s.reviewOverlay}`}/>
          <AlertDialog.Content className={`${adminSans.variable} ${adminMono.variable} ${controls.dialog} ${s.reviewDialog}`}
            style={{...appearance.style,colorScheme:appearance.mode}} onEscapeKeyDown={event=>{if(saving.current)event.preventDefault();}}>
            <AlertDialog.Title className={controls.dialogTitle}>Review access change</AlertDialog.Title>
            <AlertDialog.Description className={controls.dialogDescription}>{member.name} · @{member.username}</AlertDialog.Description>
            <dl className={s.reviewScope}>
              <div><dt>Current access</dt><dd><AccessSnapshot role={member.role} games={member.gameIds} events={member.eventIds}/></dd></div>
              <div><dt>New access</dt><dd><AccessSnapshot role={role} games={proposedGames} events={[]}/></dd></div>
            </dl>
            {message&&<p role="alert" className={s.help}>{message}</p>}
            <div className={s.reviewActions}>
              <AlertDialog.Cancel asChild><AdminButton variant="secondary" disabled={busy}>Cancel</AdminButton></AlertDialog.Cancel>
              <AdminButton disabled={busy||stale} aria-busy={busy} onClick={()=>void save()}>{busy?"Saving…":role==="member"?"Remove access":"Confirm change"}</AdminButton>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>}
  </div>;
}

function AccessHistory(){
  const [entries,setEntries]=useState<AccessHistoryEntry[]>([]);
  const [before,setBefore]=useState<string|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [setupPending,setSetupPending]=useState(false);
  const request=useRef<AbortController|null>(null);

  const load=useCallback(async(cursor:string|null=null)=>{
    request.current?.abort();
    const controller=new AbortController();
    request.current=controller;
    setBusy(true);
    setError("");
    setSetupPending(false);
    try{
      const response=await fetch(`/api/admin/members?view=history${cursor?"&before="+encodeURIComponent(cursor):""}`,{cache:"no-store",signal:controller.signal});
      const data=await response.json();
      if(!controller.signal.aborted&&data.code==="HISTORY_SETUP_PENDING")setSetupPending(true);
      if(!response.ok)throw Error(data.error);
      if(!controller.signal.aborted){
        setEntries(previous=>cursor?[...previous,...data.entries]:data.entries);
        setBefore(data.nextBefore);
      }
    }catch(error){
      if(!controller.signal.aborted)setError(error instanceof Error?error.message:"Access history could not be loaded.");
    }finally{
      if(!controller.signal.aborted)setBusy(false);
    }
  },[]);
  useEffect(()=>{
    const start=setTimeout(()=>void load(),0);
    return()=>{clearTimeout(start);request.current?.abort();};
  },[load]);

  return <AdminPanel title="Access history" icon={ClockCounterClockwiseIcon} action={
    <AdminButton variant="secondary" icon={ArrowClockwiseIcon} disabled={busy} onClick={()=>void load()}>Reload history</AdminButton>
  }>
    {busy&&!entries.length?<p role="status">Loading access history…</p>:entries.length>0?
      <BoardTable aria-label="Workspace access changes">
        <TableHeader><TableColumn isRowHeader>Account</TableColumn><TableColumn>Previous access</TableColumn><TableColumn>New access</TableColumn><TableColumn>Changed by</TableColumn><TableColumn>When</TableColumn></TableHeader>
        <TableBody>{entries.map(entry=><TableRow key={entry.id}>
          <TableCell>{entry.target}</TableCell>
          <TableCell><AccessSnapshot role={entry.beforeRole} games={entry.beforeGames} events={entry.beforeEvents}/></TableCell>
          <TableCell><AccessSnapshot role={entry.afterRole} games={entry.afterGames} events={entry.afterEvents}/></TableCell>
          <TableCell>{entry.actor}</TableCell>
          <TableCell><time dateTime={entry.changedAt}>{formatDate(entry.changedAt,true,true)}</time></TableCell>
        </TableRow>)}</TableBody>
      </BoardTable>:!error&&<AdminEmpty title="No access changes recorded" detail="Changes will appear here as they happen."/>}
    {setupPending?<AdminEmpty title="Access history setup pending" detail={error}/>:error&&
      <p role="alert" className={s.help}>{error} Use Reload history to try again.</p>}
    {before&&<div className={s.historyMore}><AdminButton variant="secondary" disabled={busy} aria-busy={busy} onClick={()=>void load(before)}>{busy?"Loading…":"Load older changes"}</AdminButton></div>}
  </AdminPanel>;
}

export function AdminAccess({role}:{role:string}){
  const [view,setView]=useState<"people"|"history">("people");
  const [members,setMembers]=useState<AdminMember[]>([]);
  const [actor,setActor]=useState("");
  const [loading,setLoading]=useState(true);
  const [reloading,setReloading]=useState(false);
  const [error,setError]=useState("");
  const [query,setQuery]=useState("");
  const [adding,setAdding]=useState(false);
  const [lookup,setLookup]=useState("");
  const [finding,setFinding]=useState(false);
  const [candidate,setCandidate]=useState<AdminMember|null>(null);
  const [findMessage,setFindMessage]=useState("");
  const lookupRequest=useRef<AbortController|null>(null);

  const load=useCallback(async(signal?:AbortSignal)=>{
    try{
      const response=await fetch("/api/admin/members",{cache:"no-store",signal});
      const value=await response.json();
      if(!response.ok)throw Error(value.error);
      if(!signal?.aborted){setMembers(value.members);setActor(value.actor);setError("");}
    }catch(error){
      if(!signal?.aborted)setError(error instanceof Error?error.message:"Access directory unavailable.");
    }finally{
      if(!signal?.aborted)setLoading(false);
    }
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    const start=setTimeout(()=>void load(controller.signal),0);
    return()=>{clearTimeout(start);controller.abort();lookupRequest.current?.abort();};
  },[load]);

  async function findAccount(){
    if(!lookup.trim()||finding)return;
    const controller=new AbortController();
    lookupRequest.current=controller;
    setFinding(true);
    setCandidate(null);
    setFindMessage("");
    try{
      const response=await fetch("/api/admin/members?candidate="+encodeURIComponent(lookup.trim()),{cache:"no-store",signal:controller.signal});
      const value=await response.json();
      if(!response.ok)throw Error(value.error);
      if(!controller.signal.aborted){
        setCandidate(value.members[0]??null);
        if(!value.members.length)setFindMessage("No unassigned account found. Check the email or username.");
      }
    }catch(error){
      if(!controller.signal.aborted)setFindMessage(error instanceof Error?error.message:"Account lookup failed.");
    }finally{
      if(!controller.signal.aborted)setFinding(false);
    }
  }
  async function reloadDirectory(){
    if(reloading)return;
    setReloading(true);
    try{await load();}finally{setReloading(false);}
  }
  function toggleAdding(){
    lookupRequest.current?.abort();
    setFinding(false);
    setAdding(old=>!old);
    setCandidate(null);
    setLookup("");
    setFindMessage("");
  }

  const visible=members.filter(member=>member.role!=="member"&&
    [member.name,member.username,member.email,roleLabel(member.role)].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const actions=<div className={s.actions}>
    <AdminButton variant="secondary" icon={ArrowClockwiseIcon} disabled={loading||reloading} aria-busy={reloading} onClick={()=>void reloadDirectory()}>{reloading?"Reloading…":"Reload"}</AdminButton>
    {role==="owner"&&<AdminButton icon={adding?XIcon:PlusIcon} onClick={toggleAdding}>{adding?"Close":"Add person"}</AdminButton>}
  </div>;

  return <div className={s.root}>
    <div className={s.views} role="group" aria-label="Access views">
      <AdminButton variant="secondary" aria-pressed={view==="people"} icon={UsersThreeIcon} onClick={()=>setView("people")}>People</AdminButton>
      <AdminButton variant="secondary" aria-pressed={view==="history"} icon={ClockCounterClockwiseIcon} onClick={()=>setView("history")}>Change history</AdminButton>
    </div>
    {view==="history"?<AccessHistory/>:<AdminPanel title="Workspace access" icon={UsersThreeIcon} action={actions} className={s.directory}>
      <div className={s.directoryTop}>
        <div className={s.summary}><span><strong>{loading||error?"—":members.length}</strong>people with access</span><AdminBadge tone={role==="owner"?"accent":"neutral"}>{role==="owner"?"Owner controls":"Read-only access"}</AdminBadge></div>
        <label className={s.search}><MagnifyingGlassIcon size={17} aria-hidden="true"/><input aria-label="Search assigned people" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Name, email or role…"/></label>
      </div>
      <p className={s.permissionNote}>Only owners can change workspace roles.</p>
      {adding&&role==="owner"&&<section className={s.addPerson} aria-label="Add person">
        <form className={s.addForm} onSubmit={event=>{event.preventDefault();void findAccount();}}>
          <AdminField label="Email or username"><input value={lookup} onChange={event=>{setLookup(event.target.value);setCandidate(null);}} placeholder="Find an existing account…" maxLength={254} required disabled={finding}/></AdminField>
          <AdminButton type="submit" variant="secondary" disabled={finding||!lookup.trim()} icon={MagnifyingGlassIcon}>{finding?"Finding…":"Find account"}</AdminButton>
        </form>
        {findMessage&&<p className={s.findMessage} role="status">{findMessage}</p>}
        {candidate&&<div className={s.cards}><AccessRow key={candidate.id} member={candidate} editable adding onSaved={async()=>{await load();setAdding(false);setCandidate(null);}}/></div>}
      </section>}
      {loading?<p role="status" className={s.loading}>Loading access…</p>:error?<AdminEmpty title="Access directory unavailable" detail={error}/>:
        visible.length?categories.map(category=>{
          const people=visible.filter(member=>member.role===category.id);
          return people.length?<section className={s.category} key={category.id} aria-label={category.label}>
            <header><ShieldCheckIcon size={20} aria-hidden="true"/><h3>{category.label}</h3><AdminBadge>{people.length}</AdminBadge></header>
            <div className={s.cards}>{people.map(member=><AccessRow key={JSON.stringify([member.id,member.role,member.gameIds,member.eventIds])} member={member} editable={role==="owner"&&member.role!=="owner"&&member.id!==actor} onSaved={()=>load()}/>)}</div>
          </section>:null;
        }):<AdminEmpty title={query.trim()?"No assigned people match":"No assigned people"} detail={query.trim()?"Try another name, email or role.":undefined}/>}
    </AdminPanel>}
  </div>;
}
