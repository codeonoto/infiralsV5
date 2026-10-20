"use client";
import {useState,type ReactNode} from "react";
import {Check} from "@phosphor-icons/react";
import {ProfileAccountConnect} from "./profile-account-connect";
import {useProfileRuntime} from "./profile-runtime";
import {validProfileLink} from "./profile-link-model";
import {profileToast} from "./profile-toast";
import styles from "./profile-owner-panels.module.css";
export function ProfileConnectionMethod({provider,name,logo,initialFlowId,authorizationFailed,onSaved,verifyOnly=false,autoAvailable=true}:{verifyOnly?:boolean;autoAvailable?:boolean;provider:string;name:string;logo:ReactNode;initialFlowId:string;authorizationFailed:boolean;onSaved:()=>void}) {
 const runtime=useProfileRuntime();
 const [mode,setMode]=useState(autoAvailable ? "auto" : "manual"),[username,setUsername]=useState(""),[url,setUrl]=useState(""),[count,setCount]=useState(""),[saving,setSaving]=useState(false);
 const hasFollowers=["youtube","instagram","x","linkedin","twitch","kick"].includes(provider);
 async function save(event:React.FormEvent){
  event.preventDefault();if(!runtime||saving)return;
  const total=count.trim()===""?null:Number(count);
  if(!username.trim()||!validProfileLink(provider,url.trim())||(total!==null&&(!Number.isSafeInteger(total)||total<0||total>1_000_000_000_000))){profileToast.error("Enter a username, valid profile link and a whole follower count.");return;}
  setSaving(true);try{await runtime.saveManualLink(provider,username.trim(),url.trim(),total);profileToast.success(`${name} connection saved.`);onSaved();}catch(error){profileToast.error(error instanceof Error?error.message:"Could not save connection.");}finally{setSaving(false);}
 }
 if(verifyOnly)return <ProfileAccountConnect provider={provider} name={name} logo={logo} initialFlowId={initialFlowId} authorizationFailed={authorizationFailed} onSaved={onSaved}/>;
 return <><div className={styles.connectionMethods} role="group" aria-label="Connection method"><button type="button" aria-pressed={mode==="auto"} disabled={saving} onClick={()=>{if(!autoAvailable){profileToast.info("Auto sync for this platform is not available yet. You can add a manual link for now.");return;}setMode("auto");}}>Auto sync</button><button type="button" aria-pressed={mode==="manual"} disabled={saving} onClick={()=>setMode("manual")}>Manual link</button></div>{mode==="auto"?<ProfileAccountConnect provider={provider} name={name} logo={logo} initialFlowId={initialFlowId} authorizationFailed={authorizationFailed} onSaved={onSaved}/>:<form onSubmit={save}><p>Manual links are not verified.</p><label htmlFor="manual-account-name">Username on {name}</label><input id="manual-account-name" required maxLength={60} value={username} onChange={event=>setUsername(event.target.value)}/><label htmlFor="manual-account-url">Profile link</label><input id="manual-account-url" type="url" required maxLength={512} placeholder="https://" value={url} onChange={event=>setUrl(event.target.value)}/>{hasFollowers&&<><label htmlFor="manual-account-count">{provider==="youtube"?"Subscribers":"Followers"} (optional)</label><input id="manual-account-count" type="number" inputMode="numeric" min="0" max="1000000000000" step="1" value={count} onChange={event=>setCount(event.target.value)}/></>}<button className={styles.save} disabled={!runtime||saving||runtime.busy} type="submit">{saving?"Saving…":"Save connection"}<Check size={16} aria-hidden="true"/></button></form>}</>;
}
