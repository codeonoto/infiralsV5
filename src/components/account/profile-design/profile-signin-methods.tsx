"use client";

import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";

import {useEffect,useState} from "react";
import {Dialog} from "radix-ui";
import {Envelope,X} from "@phosphor-icons/react";
import {DiscordLogoIcon,GoogleColorLogoIcon} from "@/components/brand-icons";
import {ProfilePassword} from "./profile-password";
import {ProfileCheckbox} from "./profile-form-controls";
import {useProfileRuntime,type DiscordAccount} from "./profile-runtime";
import {profileToast} from "./profile-toast";
import styles from "./profile-settings.module.css";

type Status={providers:string[];email:string|null;providerEmails:Record<"google"|"discord"|"email",string|null>;canUnlink:boolean;discord:DiscordAccount|null};
const methods=[{id:"discord",label:"Discord",Icon:DiscordLogoIcon},{id:"google",label:"Google",Icon:GoogleColorLogoIcon},{id:"email",label:"Email",Icon:Envelope}] as const;
async function accountRequest<T>(ownerKey:string,action?:"link"|"unlink",provider:"discord"|"google"="discord"):Promise<T> {
 const response=await fetch("/api/account/discord",{method:action?"POST":"GET",credentials:"same-origin",cache:"no-store",headers:{"X-Profile-Owner":ownerKey,...(action?{"Content-Type":"application/json"}:{})},...(action?{body:JSON.stringify({action,provider})}:{})});
 const value=await response.json();
 if (!response.ok) throw new Error(typeof value.error==="string" ? value.error : value.error?.message ?? "Sign-in methods are unavailable.");
 return value;
}
export function ProfileSigninMethods() {
 const runtime=useProfileRuntime();
 const [status,setStatus]=useState<Status|null>(null),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(false);
 const ownerKey=runtime?.ownerKey;
 useEffect(()=>{
  let active=true;
  const load=()=>{if(ownerKey) void accountRequest<Status>(ownerKey).then(next=>{if(active)setStatus(next);}).catch(error=>{if(active)profileToast.error(error.message);});};
  load();window.addEventListener("profile-password-updated",load);
  return()=>{active=false;window.removeEventListener("profile-password-updated",load);};
 },[ownerKey]);
 if (!runtime) return null;
 const disabled=busy||runtime.busy;
 async function refresh() {
  setBusy(true);
  try {setStatus(await accountRequest<Status>(runtime!.ownerKey));await runtime!.refreshDiscord();}
  catch(error){profileToast.error(error instanceof Error?error.message:"Sign-in methods unavailable.");}
  finally {setBusy(false);}
 }
 async function link(provider:"discord"|"google") {
  const popup=window.open("about:blank","_blank");
  if (!popup) {profileToast.error("Allow a new tab for INFIRALS, then try again.");return;}
  popup.opener=null;setBusy(true);
  try {const next=await accountRequest<{url:string}>(runtime!.ownerKey,"link",provider);popup.location.replace(next.url);profileToast.info("Complete authorization, then return and refresh your sign-in methods.");}
  catch(error){popup.close();profileToast.error(error instanceof Error?error.message:"Account linking failed.");}
  finally {setBusy(false);}
 }
 async function unlink() {
  setBusy(true);
  try {await accountRequest(runtime!.ownerKey,"unlink");setConfirm(false);await refresh();profileToast.success("Discord sign-in removed.");}
  catch(error){profileToast.error(error instanceof Error?error.message:"Discord could not be unlinked.");}
  finally{setBusy(false);}
 }
 return <><p>Use email, Google or Discord with one account.</p>
  <div className={`${styles.loginMethods} ${styles.connectedMethods}`}>{methods.map(({id,label,Icon})=>{
   const linked=status?.providers.includes(id);
   return <div key={id} className={id==="discord"?styles.discordMethod:undefined}><Icon size={21} aria-hidden="true" /><div className={styles.methodDetails}><strong>{label}</strong><small>{!status?"Checking…":linked ? id==="discord" ? status.discord?.username ?? "Connected" : "Connected" : "Not linked"}</small>{id==="discord" && <p className={styles.discordNote}><strong>Link Discord for sign-in. Use the toggle to show it on your public profile.</strong></p>}</div>
    <div className={styles.methodRowActions}>
    {linked && <button type="button" className={styles.emailIcon} aria-label={`Show ${label} email`} title={`Show ${label} email`} onClick={()=>{const email=status?.providerEmails?.[id];profileToast.info(email?<>{label} email: <strong className={styles.emailAddress}>{email}</strong></>:id==="email"?"Account email is unavailable.":`${label} has not shared an email address.`);}}><Envelope size={17} aria-hidden="true" /></button>}
    {id==="discord" && linked ? <div className={styles.methodActions}><button type="button" disabled={disabled||!status?.canUnlink} aria-label="Unlink Discord sign-in" title={status?.canUnlink?"Unlink Discord sign-in":"Keep another verified sign-in method before unlinking Discord"} onClick={()=>setConfirm(true)}>Unlink</button><ProfileCheckbox toggle label="Show Discord on public profile" checked={runtime.discord?.visible ?? false} disabled={disabled||!runtime.discord} onChange={value=>void runtime.setDiscordVisible(value).catch(error=>profileToast.error(error.message))} /></div>
     : !linked && id==="email" ? <ProfilePassword enabled={!disabled && Boolean(status)} addOnly triggerLabel="Connect" /> : !linked ? <button type="button" disabled={!status||disabled} aria-label={`Connect ${label} sign-in`} onClick={()=>void link(id as "discord"|"google")}>Connect</button> : id==="google" ? <button type="button" onClick={()=>profileToast.info("Google is your primary sign-in method and cannot be removed here. To delete your INFIRALS account, open Delete account below Sessions.")}>Primary account</button> : null}
    </div>
   </div>;
  })}</div>
  <div className={styles.methodRefresh}><button type="button" disabled={disabled} onClick={()=>void refresh()}>{busy?"Checking…":"Refresh sign-in methods"}</button></div>
  <Dialog.Root open={confirm} onOpenChange={setConfirm}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.dialog}><div className={styles.dialogHeading}><Dialog.Title>Unlink Discord sign-in?</Dialog.Title><Dialog.Close aria-label="Close Discord unlink confirmation"><X size={19} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>You will use your other linked method to sign in. Discord will also stop appearing on your public profile. To keep Discord login and only hide your profile connection, turn off the toggle instead.</Dialog.Description><div className={styles.actions}><Dialog.Close asChild><button type="button">Keep linked</button></Dialog.Close><button type="button" disabled={busy} onClick={()=>void unlink()}>Unlink Discord sign-in</button></div></ProfileDialogContent></Dialog.Portal></Dialog.Root>

 </>;
}
