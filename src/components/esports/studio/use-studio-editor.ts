"use client";
import { useCallback,useEffect,useRef,useState } from "react";
import { validateStudioDocument,type StudioDocument,type StudioRecord } from "@/lib/esports/studio-model";
import type { StudioAccess } from "@/lib/esports/studio-server";
import { normalizeStudioLiveFeed } from "@/lib/esports/studio-live-feed";
import { sameStudioValue,sameStudioDraft } from "@/lib/esports/studio-equality";

export function useStudioEditor(access:StudioAccess,seeds:StudioDocument[],initialId?:string){
  const initial=[...access.records.map(r=>r.draft),...seeds.filter(d=>!access.records.some(r=>r.id===d.event.id))];
  const first=initial.find(d=>d.event.id===initialId)??initial.find(d=>d.event.game==="bgmi")??initial[0];
  const [records,setRecords]=useState(access.records),recordsRef=useRef(records);
  const [draft,setDraft]=useState(first),draftRef=useRef(first);
  const [dirty,setDirty]=useState(false),[busy,setBusy]=useState<string|null>(null),busyRef=useRef(false);
  const dirtyRef=useRef(false);
  const unloadHandler=useRef<((event:BeforeUnloadEvent)=>void)|null>(null);
  const [errors,setErrors]=useState<string[]>([]),[message,setMessage]=useState("");
  const [conflict,setConflict]=useState(false);
  const [pendingId,setPendingId]=useState<string|null>(null);
  const past=useRef<StudioDocument[]>([]),future=useRef<StudioDocument[]>([]),[historyCount,setHistoryCount]=useState({undo:0,redo:0});
  const refreshHistory=useCallback(()=>setHistoryCount({undo:past.current.length,redo:future.current.length}),[]);
  const documents=[...records.map(r=>r.draft),...seeds.filter(d=>!records.some(r=>r.id===d.event.id))];
  const record=records.find(r=>r.id===draft?.event.id);
  const updateRecord=useCallback((row:StudioRecord)=>{const next=[row,...recordsRef.current.filter(r=>r.id!==row.id)];recordsRef.current=next;setRecords(next);},[]);
  const setWorking=useCallback((next:StudioDocument)=>{draftRef.current=next;setDraft(next);},[]);
  const edit=useCallback((fn:(d:StudioDocument)=>void)=>{
    const current=draftRef.current;if(!current)return;
    const next=structuredClone(current);fn(next);
    if(sameStudioValue(current,next))return;
    normalizeStudioLiveFeed(next);
    if(sameStudioValue(current,next))return;
    past.current=[...past.current.slice(-39),current];future.current=[];refreshHistory();setWorking(next);
    const saved=recordsRef.current.find(r=>r.id===next.event.id);
    const changed=!saved?.revision||!sameStudioDraft(next,saved.draft);dirtyRef.current=changed;setDirty(changed);setErrors([]);setMessage("");if(!changed)setConflict(false);
  },[setWorking,refreshHistory]);
  const perform=useCallback(async(action:string,value?:StudioDocument,quiet=false)=>{
    const current=value??draftRef.current;if(!current||busyRef.current||access.state!=="ready")return false;
    const saved=recordsRef.current.find(r=>r.id===current.event.id);
    if(action==="save"&&saved?.revision&&sameStudioDraft(current,saved.draft)){dirtyRef.current=false;setDirty(false);setConflict(false);setErrors([]);return true;}
    let problems:string[];try{problems=validateStudioDocument(current,action!=="save");}catch{problems=["Check the event fields before saving."];}
    if(problems.length){setErrors(problems);return false;}
    busyRef.current=true;setBusy(action);setErrors([]);setMessage("");
    const revision=recordsRef.current.find(r=>r.id===current.event.id)?.revision??0;
    try{
      const response=await fetch("/api/admin/esports",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,revision,document:current}),signal:AbortSignal.timeout(20000)}),result=await response.json();
      if(!response.ok){if(response.status===409)setConflict(true);throw new Error(result.error??"The update could not be saved.");}
      updateRecord(result.record);
      setConflict(false);
      if(draftRef.current===current){setWorking(result.record.draft);dirtyRef.current=false;setDirty(false);}
      if(!quiet)setMessage(action==="save"?"Draft saved.":action==="break"?"LIVE stopped. Event remains ongoing.":action==="start"?"Match is LIVE.":action==="confirm-live"?"LIVE confirmation renewed.":"Changes published.");
      return true;
    }catch(e){setErrors([e instanceof Error?e.message:"The update could not be saved."]);return false;}
    finally{busyRef.current=false;setBusy(null);}
  },[access.state,updateRecord,setWorking]);
  useEffect(()=>{
    if(access.state!=="ready")return;
    const controller=new AbortController();let running=false;
    async function sync(){
      if(document.hidden||busyRef.current||running)return;running=true;
      try{
        const response=await fetch("/api/admin/esports?versions=1",{cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])}),result=await response.json();
        if(!response.ok)throw new Error(result.error);
        const current=draftRef.current;if(!current)return;
        const latest=result.versions.find((v:{id:string})=>v.id===current.event.id),local=recordsRef.current.find(r=>r.id===current.event.id);
        if(latest&&local&&latest.revision>local.revision){
          if(dirtyRef.current){setConflict(true);setErrors(["Another editor updated this event. Save your export, then load the latest version."]);}
          else{
            const loaded=await fetch("/api/admin/esports?event="+current.event.id,{cache:"no-store",signal:controller.signal}),data=await loaded.json();
            if(loaded.ok&&!dirtyRef.current&&!busyRef.current&&draftRef.current?.event.id===current.event.id&&data.record.revision>=(recordsRef.current.find(r=>r.id===current.event.id)?.revision??0)){updateRecord(data.record);setWorking(data.record.draft);}
          }
        }
      }catch(e){if(!controller.signal.aborted&&e instanceof Error&&!/timeout|abort/i.test(e.name))setErrors([e.message]);}
      finally{running=false;}
    }
    void sync();const timer=window.setInterval(()=>void sync(),15000),visible=()=>{if(!document.hidden)void sync();};document.addEventListener("visibilitychange",visible);
    return()=>{controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",visible);};
  },[access.state,setWorking,updateRecord]);
  useEffect(()=>{if(!dirty)return;const handler=(e:BeforeUnloadEvent)=>e.preventDefault();unloadHandler.current=handler;window.addEventListener("beforeunload",handler);return()=>{window.removeEventListener("beforeunload",handler);if(unloadHandler.current===handler)unloadHandler.current=null;};},[dirty]);
  useEffect(()=>{const handler=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();void perform("save");}};window.addEventListener("keydown",handler);return()=>window.removeEventListener("keydown",handler);},[perform]);
  function history(direction:"undo"|"redo"){
    const from=direction==="undo"?past:future,to=direction==="undo"?future:past,next=from.current.pop();if(!next||!draftRef.current)return;to.current.push(draftRef.current);setWorking(next);const saved=recordsRef.current.find(r=>r.id===next.event.id);const changed=!saved?.revision||!sameStudioDraft(next,saved.draft);dirtyRef.current=changed;setDirty(changed);if(!changed)setConflict(false);setErrors([]);refreshHistory();
  }
  function load(id:string){
    const next=recordsRef.current.find(r=>r.id===id)?.draft??seeds.find(d=>d.event.id===id);if(!next)return;
    if(unloadHandler.current){window.removeEventListener("beforeunload",unloadHandler.current);unloadHandler.current=null;}
    setWorking(structuredClone(next));dirtyRef.current=false;setDirty(false);setErrors([]);setConflict(false);setPendingId(null);past.current=[];future.current=[];refreshHistory();
    const url=new URL(window.location.href);url.searchParams.set("event",id);window.history.replaceState(null,"",url);
  }
  function select(id:string){if(dirtyRef.current||busyRef.current)setPendingId(id);else load(id);}
  async function reload(){
    setBusy("reload");try{const response=await fetch("/api/admin/esports",{cache:"no-store",signal:AbortSignal.timeout(20000)}),result=await response.json();if(!response.ok)throw new Error(result.error);recordsRef.current=result.records;setRecords(result.records);if(draftRef.current)load(draftRef.current.event.id);setMessage("Latest saved version loaded.");}catch(e){setErrors([e instanceof Error?e.message:"Could not reload."]);}finally{setBusy(null);}
  }
  function create(document:StudioDocument){const row:StudioRecord={id:document.event.id,revision:0,draft:document,published:null,publishedAt:null,updatedAt:new Date().toISOString(),history:[]};updateRecord(row);setWorking(document);dirtyRef.current=true;setDirty(true);setErrors([]);past.current=[];future.current=[];}
  return {draft,record,records,documents,dirty,busy,errors,message,conflict,pendingId,setPendingId,edit,perform,select,load,reload,create,cancel:()=>{if(draftRef.current)load(draftRef.current.event.id);},setErrors,setMessage,undo:()=>history("undo"),redo:()=>history("redo"),canUndo:historyCount.undo>0,canRedo:historyCount.redo>0};
}
