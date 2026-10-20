"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {ArrowClockwise,CaretLeft,CaretRight,Desktop,DeviceMobile,DeviceTablet,Question,SignOut} from "@phosphor-icons/react";
import {useProfileRuntime} from "./profile-runtime";
import {profileToast} from "./profile-toast";
import styles from "./profile-settings.module.css";

type Session={id:string;current:boolean;device:string;name:string;browser:string;createdAt:string|null;lastSeenAt:string|null};
export function ProfileSessions() {
 const runtime=useProfileRuntime(),ownerKey=runtime?.ownerKey;
 const [items,setItems]=useState<Session[]>([]),[loading,setLoading]=useState(Boolean(ownerKey)),[busy,setBusy]=useState(false),[page,setPage]=useState(0);
 const mounted=useRef(false),running=useRef(false);
 const load=useCallback(async()=>{
  if(!ownerKey||running.current)return;running.current=true;setLoading(true);
  try{const response=await fetch("/api/account/sessions",{cache:"no-store",headers:{"X-Profile-Owner":ownerKey}}),result=await response.json();if(!response.ok)throw Error(result.error??"Sessions unavailable.");if(mounted.current)setItems(result.sessions);}
  catch(error){if(mounted.current)profileToast.error(error instanceof Error?error.message:"Sessions unavailable.");}
  finally{running.current=false;if(mounted.current)setLoading(false);}
 },[ownerKey]);
 useEffect(()=>{mounted.current=true;const initial=window.setTimeout(()=>void load(),0);const focus=()=>void load();window.addEventListener("focus",focus);return()=>{mounted.current=false;window.clearTimeout(initial);window.removeEventListener("focus",focus);};},[ownerKey,load]);
 async function signOut(sessionId?:string) {
  if(!ownerKey||running.current)return;running.current=true;setBusy(true);
  try {
   const response=await fetch("/api/account/sessions",{method:"POST",headers:{"Content-Type":"application/json","X-Profile-Owner":ownerKey},body:JSON.stringify(sessionId?{action:"one",sessionId}:{action:"others"})}),result=await response.json();
   if(!response.ok)throw Error(result.error??"Session could not be signed out.");
   if(result.currentRemoved){window.location.replace("/auth");return;}
   setItems(current=>sessionId?current.filter(item=>item.id!==sessionId):current.filter(item=>item.current));profileToast.success(sessionId?"Session signed out.":"Other sessions signed out.");
  }catch(error){profileToast.error(error instanceof Error?error.message:"Session could not be signed out.");}
  finally{running.current=false;setBusy(false);}
 }
 const pages=Math.max(1,Math.ceil(items.length/3)),currentPage=Math.min(page,pages-1);
 return <><div className={styles.sessionHeading}><h2>Sessions</h2><div><button type="button" className={styles.sessionIconButton} disabled={loading||busy||!ownerKey} aria-label="Refresh sessions" title="Refresh sessions" onClick={()=>void load()}><ArrowClockwise size={17} aria-hidden="true"/></button><button type="button" className={styles.sessionIconButton} disabled={loading||busy||items.filter(item=>!item.current).length===0} aria-label="Sign out other sessions" title="Sign out other sessions" onClick={()=>void signOut()}><SignOut size={18} aria-hidden="true"/></button></div></div>
  <div className={styles.sessionGrid}>{loading&&!items.length?<p role="status">Loading sessions…</p>:items.length?items.slice(currentPage*3,currentPage*3+3).map(item=>{const Icon=item.device==="mobile"?DeviceMobile:item.device==="tablet"?DeviceTablet:item.device==="desktop"?Desktop:Question;return <div className={styles.sessionDevice} key={item.id}><Icon size={32} aria-hidden="true"/><strong title={item.name}>{item.name}</strong><span>{item.browser}</span>{item.current&&<small>Current session</small>}{item.lastSeenAt&&<time dateTime={item.lastSeenAt} title="Last recorded activity">{new Date(item.lastSeenAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</time>}<button type="button" disabled={busy||loading} onClick={()=>void signOut(item.id)} aria-label={`Sign out ${item.current?"this session":item.name+" session"}`}>Sign out</button></div>;}):<p>{ownerKey?"No sessions to show. Refresh to retry.":"Open your saved account to view active sessions."}</p>}</div>
  {items.length>3&&<div className={styles.sessionPagination}><span>{currentPage+1} / {pages}</span><button type="button" className={styles.sessionIconButton} aria-label="Previous sessions" disabled={currentPage===0} onClick={()=>setPage(current=>Math.max(0,current-1))}><CaretLeft size={16} aria-hidden="true"/></button><button type="button" className={styles.sessionIconButton} aria-label="Next sessions" disabled={currentPage===pages-1} onClick={()=>setPage(current=>Math.min(pages-1,current+1))}><CaretRight size={16} aria-hidden="true"/></button></div>}
 </>;
}
