"use client";
import {useEffect,useRef,useState} from "react";
import {appendLog} from "@/lib/admin/log-buffer";
import type {OperationLog,OperationService} from "@/lib/admin/operations";
import {logLevel} from "@/lib/admin/log-level";
import {formatDate} from "./admin-format";
import s from "./admin-logs.module.css";
type LogProps={service:OperationService|undefined;streaming:boolean;checkedAt:string};
export function AdminLogs(props:LogProps){return <LiveAdminLogs key={props.service?.id??"none"} {...props}/>;}
function LiveAdminLogs({service,streaming,checkedAt}:LogProps){
  const [logs,setLogs]=useState<OperationLog[]>(service?.logs??[]),[connection,setConnection]=useState("connecting");
  const [filter,setFilter]=useState("all"),[follow,setFollow]=useState(true),region=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!service?.id||!streaming)return;
    let source:EventSource|null=null;
    const connect=()=>{
      source?.close();source=null;
      if(document.hidden){setConnection("paused");return;}
      setConnection("connecting");
      source=new EventSource("/api/admin/logs?service="+encodeURIComponent(service.id));
      source.addEventListener("heartbeat",()=>setConnection("live"));
      source.addEventListener("log",event=>{try{const line=JSON.parse((event as MessageEvent).data);setLogs(old=>appendLog(old,line));setConnection("live");}catch{}});
      source.addEventListener("unavailable",()=>setConnection("reconnecting"));
      source.onerror=()=>setConnection("reconnecting");
    };
    // Start asynchronously; connection events own subsequent state updates.
    const timer=setTimeout(connect,0);
    document.addEventListener("visibilitychange",connect);
    return()=>{clearTimeout(timer);source?.close();document.removeEventListener("visibilitychange",connect);};
  },[service?.id,streaming]);
  const entries=streaming?logs:service?.logs;
  useEffect(()=>{if(follow&&region.current)region.current.scrollTop=region.current.scrollHeight;},[entries,follow,filter]);
  const visible=entries?.filter(line=>filter==="all"||logLevel(line)===filter)??[];
  const status=!streaming?"Last observation":connection==="live"?"Live":connection==="paused"?"Paused":connection==="connecting"?"Connecting":"Reconnecting";
  return <div className={s.root}>
    <div className={s.terminalHeader}><span className={s.windowDots} aria-hidden="true"><i/><i/><i/></span><code>{service?.id??"Service journal"}</code><span className={s.streaming} role="status" data-online={streaming&&connection==="live"}><i/>{status}</span></div>
    <div className={s.toolbar}>
      <div role="group" aria-label="Log level">{["all","error","warning","info","success"].map(level=><button type="button" key={level} aria-pressed={filter===level} data-level={level} onClick={()=>setFilter(level)}>{level}<span>{level==="all"?entries?.length??0:entries?.filter(line=>logLevel(line)===level).length??0}</span></button>)}</div>
      {streaming&&<label><input type="checkbox" checked={follow} onChange={event=>setFollow(event.target.checked)}/>Follow logs</label>}
    </div>
    <div ref={region} className={s.logs} tabIndex={0} role="region" aria-label={`${service?.name??"Service"} logs`}>
      {visible.length?visible.map((line,index)=>{const level=logLevel(line);return <div className={s.logLine} key={`${line.at}-${index}`} data-level={level}><time dateTime={line.at||undefined}>{line.at?formatDate(line.at):"—"}</time><span className={s.level}>{level}</span><code>{line.message}</code></div>;}):<p>No {filter==="all"?"recent":filter} entries for this service.</p>}
    </div>
    <div className={s.footer}><span>{visible.length} of {entries?.length??0} buffered entries</span><span>{streaming?"Sanitized journal":`Observed ${formatDate(checkedAt)}`}</span></div>
  </div>;
}
