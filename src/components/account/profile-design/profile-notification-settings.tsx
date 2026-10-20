"use client";
import {useEffect,useRef,useState} from "react";
import {Bell,CaretLeft,CaretRight} from "@phosphor-icons/react";
import {ProfileGlassCard} from "@/components/ui/profile-glass-card";
import {profileFetch} from "@/lib/member-profile/client";
import {ProfileCheckbox} from "./profile-form-controls";
import {useProfileRuntime,type NotificationPreferences} from "./profile-runtime";
import {notificationFilterLabels,type NotificationItem} from "./profile-notification-model";
import {profileToast} from "./profile-toast";
import styles from "./profile-settings.module.css";

type History={items:NotificationItem[];total:number;page:number;pageCount:number;retentionDays:number};
const defaults:NotificationPreferences={community:true,games:true,requests:true,mentions:true,system:true};
export function ProfileNotificationSettings() {
 const runtime=useProfileRuntime(),ownerKey=runtime?.ownerKey;
 const [local,setLocal]=useState(defaults),[birthday,setBirthday]=useState(true),[saving,setSaving]=useState(false);
 const [history,setHistory]=useState<History|null>(null),[filter,setFilter]=useState("View all"),[page,setPage]=useState(0),[version,setVersion]=useState(0),[loading,setLoading]=useState(Boolean(ownerKey)),[failed,setFailed]=useState(false);
 const pending=useRef(false),values=runtime?.notifications??local,wishes=runtime?.birthday??birthday;
 useEffect(()=>{
  if(!ownerKey)return;let active=true;
  const load=async()=>{setLoading(true);setFailed(false);try{const category=filter==="View all"?"all":filter.toLowerCase();const result=await profileFetch<History>(`/notifications/history?category=${category}&page=${page}`,"GET",undefined,ownerKey);if(active)setHistory(result);}catch(error){if(active){setFailed(true);profileToast.error(error instanceof Error?error.message:"Notification history unavailable.");}}finally{if(active)setLoading(false);}};
  void load();const refresh=()=>void load();window.addEventListener("infirals:notifications-updated",refresh);
  return()=>{active=false;window.removeEventListener("infirals:notifications-updated",refresh);};
 },[ownerKey,filter,page,version]);
 async function save(key:"requests"|"mentions"|"system"|"birthday",value:boolean) {
  if(pending.current||runtime?.busy)return;
  const notices={...values,requests:values.requests??values.community,mentions:values.mentions??values.community,system:values.system??true};
  if(key!=="birthday")notices[key]=value;
  if(key==="requests")notices.community=value;
  if(key==="system")notices.games=value;
  if(!runtime){if(key==="birthday")setBirthday(value);else setLocal(notices);return;}
  pending.current=true;setSaving(true);
  try{await runtime.savePreferences({birthday:key==="birthday"?value:wishes,notifications:notices});}
  catch{/* The shared save recovery toast retains the original request. */}
  finally{pending.current=false;setSaving(false);}
 }
 const disabled=saving||runtime?.busy;
 return <div className={styles.notificationLayout}>
  <ProfileGlassCard className={`${styles.card} ${styles.preferencesPanel}`}><h2>Notification preferences</h2><p>Changes save automatically.</p>
   <div className={styles.subcard}><div className={styles.noticeHeading}><h3>Requests</h3><ProfileCheckbox toggle label="Request notifications" checked={values.requests??values.community} disabled={disabled} onChange={value=>void save("requests",value)}/></div><p>Incoming friend requests and connection requests.</p></div>
   <div className={styles.subcard}><div className={styles.noticeHeading}><h3>Mentions</h3><ProfileCheckbox toggle label="Mention notifications" checked={values.mentions??values.community} disabled={disabled} onChange={value=>void save("mentions",value)}/></div><p>Mentions will appear when this feature is available.</p></div>
   <div className={styles.subcard}><div className={styles.noticeHeading}><h3>System</h3><ProfileCheckbox toggle label="System notifications" checked={values.system??true} disabled={disabled} onChange={value=>void save("system",value)}/></div><p>Confirmed account, profile and My Games activity.</p><div className={styles.birthdayPreference}><div className={styles.noticeHeading}><h3>Birthday wishes</h3><ProfileCheckbox toggle label="Birthday wishes" checked={wishes} disabled={disabled} onChange={value=>void save("birthday",value)}/></div><p>Enabled by default. Delivery is planned; your date of birth stays private.</p></div></div>
   {saving&&<span role="status" className={styles.preferenceSaving}>Saving…</span>}
  </ProfileGlassCard>
  <ProfileGlassCard className={`${styles.card} ${styles.historyPanel}`}><div className={styles.historyHeading}><h2>Notification history</h2><span>Last 28 days</span></div>
   <div className={styles.historyFilters} role="group" aria-label="Filter notification history">{notificationFilterLabels.map(label=><button type="button" key={label} aria-pressed={filter===label} onClick={()=>{setFilter(label);setPage(0);}}>{label}</button>)}</div>
   <div className={styles.historyScroll}>{loading?<p role="status">Loading history…</p>:failed?<div className={styles.historyEmpty}><Bell size={28} aria-hidden="true"/><p>History is unavailable right now.</p><button type="button" onClick={()=>setVersion(value=>value+1)}>Retry</button></div>:history?.items.length?<ul>{history.items.map(item=><li key={item.id}><button type="button" onClick={()=>runtime?.navigate(item.section)}><span className={styles.historyCategory} data-category={item.category}>{item.category}</span><strong>{item.title}</strong>{item.at&&<time dateTime={item.at}>{new Date(item.at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</time>}</button></li>)}</ul>:<div className={styles.historyEmpty}><Bell size={28} aria-hidden="true"/><strong>{filter==="View all"?"No notifications yet":`No ${filter.toLowerCase()} yet`}</strong><p>Your confirmed activity from the last 28 days appears here.</p></div>}</div>
   {history&&history.pageCount>1&&<div className={styles.sessionPagination}><span>{history.page+1} / {history.pageCount}</span><button type="button" className={styles.sessionIconButton} disabled={loading||history.page===0} aria-label="Previous notification history" onClick={()=>setPage(history.page-1)}><CaretLeft size={16} aria-hidden="true"/></button><button type="button" className={styles.sessionIconButton} disabled={loading||history.page>=history.pageCount-1} aria-label="Next notification history" onClick={()=>setPage(history.page+1)}><CaretRight size={16} aria-hidden="true"/></button></div>}
  </ProfileGlassCard>
 </div>;
}
