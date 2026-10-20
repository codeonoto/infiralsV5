"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import {useEffect,useState,type FormEvent} from "react";
import {Dialog} from "radix-ui";
import {Trash,X} from "@phosphor-icons/react";
import {Turnstile} from "@/components/accounts/turnstile";
import {useProfileRuntime} from "./profile-runtime";
import {profileToast} from "./profile-toast";
import {accountDeletionTime} from "./account-deletion-clock";
import styles from "./profile-settings.module.css";

type DeletionStatus={pending:boolean;dueAt:string|null;status:"scheduled"|"processing"|null;serverNow:string};
export function ProfileDeleteAccount({ownerKey:providedOwner,recovery=false}:{ownerKey?:string;recovery?:boolean}) {
 const runtime=useProfileRuntime(),ownerKey=providedOwner??runtime?.ownerKey;
 const [status,setStatus]=useState<DeletionStatus|null>(null),[busy,setBusy]=useState(false),[open,setOpen]=useState(false);
 const [stage,setStage]=useState<"send"|"verify"|"confirm">("send"),[intent,setIntent]=useState<"schedule"|"delete_now">("schedule");
 const [token,setToken]=useState(""),[attempt,setAttempt]=useState(0),[code,setCode]=useState(""),[confirmation,setConfirmation]=useState("");
 const [clock,setClock]=useState(0),[offset,setOffset]=useState(0);
 function update(next:DeletionStatus) {setStatus(next);setOffset(new Date(next.serverNow).getTime()-Date.now());setClock(Date.now());}
 useEffect(()=>{
  if(!ownerKey)return;
  let active=true;
  const load=async()=>{try{const response=await fetch("/api/account/deletion",{cache:"no-store",headers:{"X-Profile-Owner":ownerKey}});const next=await response.json();if(response.status===401&&recovery){window.location.replace("/auth");return;}if(!response.ok)throw Error(next.error??"Deletion status is unavailable.");if(active){setStatus(next);setOffset(new Date(next.serverNow).getTime()-Date.now());setClock(Date.now());}}catch(error){if(active)profileToast.error(error instanceof Error?error.message:"Deletion status is unavailable.");}};
  void load();
  const poll=recovery?setInterval(()=>{if(!document.hidden)void load();},30000):null;
  return()=>{active=false;if(poll)clearInterval(poll);};
 },[ownerKey,recovery]);
 useEffect(()=>{if(!status?.pending)return;const tick=()=>setClock(Date.now());const timer=setInterval(()=>{if(!document.hidden)tick();},1000);document.addEventListener("visibilitychange",tick);return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",tick);};},[status?.pending]);
 const {remaining,label:countdown}=accountDeletionTime(status?.dueAt??null,clock,offset);
 const processing=status?.status==="processing"||Boolean(status?.pending&&!remaining);
 async function request(action:string,extra:object={}) {
  const response=await fetch("/api/account/deletion",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","X-Profile-Owner":ownerKey!},body:JSON.stringify({action,...extra})});
  const value=await response.json();if(!response.ok)throw Error(value.error??"Account deletion is unavailable.");return value;
 }
 function changeOpen(next:boolean) {if(busy)return;setOpen(next);setStage("send");setToken("");setCode("");setConfirmation("");setAttempt(value=>value+1);}
 function begin(nextIntent:"schedule"|"delete_now") {if(!ownerKey){profileToast.info("Open your saved account to manage deletion.");return;}setIntent(nextIntent);changeOpen(true);}
 async function cancel() {
  setBusy(true);try{update(await request("cancel"));profileToast.success("Account deletion cancelled. Your profile is active again.");if(recovery)window.location.replace("/account/profile/edit?section=account&accountPane=delete-account");}catch(error){profileToast.error(error instanceof Error?error.message:"Deletion could not be cancelled.");}finally{setBusy(false);}
 }
 async function submit(event:FormEvent) {
  event.preventDefault();setBusy(true);
  try {
   if(stage==="send"){await request("send",{captchaToken:token});setStage("verify");setToken("");profileToast.info("Verification code sent to your account email.");}
   else if(stage==="verify"){await request("verify",{code});setStage("confirm");setCode("");}
   else {
    const result=await request(intent,{confirmation});
    if(result.deleted){window.location.replace("/auth?account=deleted");return;}
    window.location.replace("/account/deletion");
   }
  }catch(error){profileToast.error(error instanceof Error?error.message:"Account deletion is unavailable.");if(stage==="send"){setToken("");setAttempt(value=>value+1);}}
  finally{setBusy(false);}
 }
 return <><h2>Delete account</h2>{status?.pending?<><p>Your account is deactivated and hidden. {processing?"Permanent deletion is in progress.":"Cancel before the deadline to restore it."}</p><div className={styles.deletionCountdown}><strong>{processing?"Deletion in progress":countdown}</strong>{!processing&&<span>until permanent deletion</span>}</div>{status.dueAt&&<p>Scheduled for {new Date(status.dueAt).toLocaleString()}.</p>}<div className={styles.actions}><button type="button" disabled={busy||processing} onClick={()=>void cancel()}>Cancel deletion</button><button type="button" className={styles.dangerButton} disabled={busy||processing} onClick={()=>begin("delete_now")}>Delete permanently now</button></div></>:<><p>Deactivate your account for 24 hours before permanent deletion. You can cancel during that time.</p><button type="button" className={styles.dangerButton} disabled={Boolean(ownerKey&&!status)||busy} onClick={()=>begin("schedule")}><Trash size={16} aria-hidden="true" />Delete account</button></>}
  <Dialog.Root open={open} onOpenChange={changeOpen}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay}/><ProfileDialogContent className={styles.dialog} onEscapeKeyDown={event=>{if(busy)event.preventDefault();}} onPointerDownOutside={event=>{if(busy)event.preventDefault();}}><div className={styles.dialogHeading}><Dialog.Title>{intent==="delete_now"?"Delete permanently now?":"Delete your INFIRALS account?"}</Dialog.Title><Dialog.Close disabled={busy} aria-label="Close account deletion"><X size={19} aria-hidden="true"/></Dialog.Close></div><Dialog.Description>{stage==="confirm"?intent==="delete_now"?"This permanently deletes your INFIRALS account, profile and uploaded profile media. It cannot be undone.":"Your profile will be hidden now. You have 24 hours to cancel before your INFIRALS account, profile and uploaded profile media are permanently deleted.":"Verify your account email before changing account deletion. Your Google and Discord accounts themselves will not be deleted."}</Dialog.Description>
   <form onSubmit={event=>void submit(event)} className={styles.emailSetup}>{stage==="send"?<Turnstile onToken={setToken} attempt={attempt}/>:stage==="verify"?<label className={styles.field}>Email verification code<input value={code} onChange={event=>setCode(event.target.value.replace(/\D/g,"").slice(0,10))} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" required disabled={busy}/></label>:<label className={styles.field}>Type DELETE to confirm<input value={confirmation} onChange={event=>setConfirmation(event.target.value)} autoComplete="off" spellCheck={false} pattern="DELETE" required disabled={busy}/></label>}
    <div className={styles.actions}><Dialog.Close asChild><button type="button" disabled={busy}>Back</button></Dialog.Close><button type="submit" className={stage==="confirm"?styles.dangerButton:undefined} disabled={busy||(stage==="send"&&!token)||(stage==="verify"&&!/^\d{6,10}$/.test(code))||(stage==="confirm"&&confirmation!=="DELETE")}>{busy?"Please wait…":stage==="send"?"Send verification code":stage==="verify"?"Verify email":intent==="delete_now"?"Delete permanently now":"Deactivate for 24 hours"}</button></div>
   </form>
  </ProfileDialogContent></Dialog.Portal></Dialog.Root>
 </>;
}
