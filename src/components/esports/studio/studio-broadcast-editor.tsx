"use client";

import Image from "next/image";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BroadcastIcon, PencilSimpleIcon, PlayIcon, PlusIcon, TrashIcon, XIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import type { StudioDocument } from "@/lib/esports/studio-model";
import type { BmsdBroadcast as MatchBroadcast } from "@/lib/esports/types";
import { esportsIsoDay, formatEsportsDate } from "@/lib/esports/date-time";
import { youtubeVideoId } from "@/lib/esports/studio-tools";
import { stageDays } from "@/lib/esports/studio-stage-plan";
import { EsportsSelect } from "../esports-select";
import live from "../bgmi-live-feed.module.css";
import s from "./studio.module.css";

type BmsdBroadcast=Omit<MatchBroadcast,"kind">&{kind:MatchBroadcast["kind"]|"trailer"};
type Props={document:StudioDocument;edit:(fn:(d:StudioDocument)=>void)=>void;container?:HTMLElement|null};

function broadcastDay(d:StudioDocument,b:BmsdBroadcast) {
  if(!b.date)return null;
  const start=d.event.archive!.stages.find(stage=>stage.id===b.stageId)?.startsOn??d.event.startsOn;
  const configured=d.event.archive!.stages.find(stage=>stage.id===b.stageId)?.days?.find(day=>day.date===b.date);
  const day=configured?.day??Math.floor((Date.parse(b.date)-Date.parse(start))/86400000)+1;
  return Number.isFinite(day)&&day>0?day:null;
}

export function StudioBroadcastEditor({document:d,edit,container}:Props) {
  const [editing,setEditing]=useState<{broadcast?:BmsdBroadcast}|null>(null);
  const [deleting,setDeleting]=useState<BmsdBroadcast|null>(null);
  const broadcasts:BmsdBroadcast[]=[...d.event.checkpoint.broadcasts,...(d.event.trailers??[])];
  return <>
    <section className={s.stageManager} aria-label="Broadcast library"><div className={s.stageCounts}><div><strong>{broadcasts.length} {broadcasts.length===1?"broadcast":"broadcasts"}</strong><span>Livestream<b>{broadcasts.filter(b=>b.kind==="live").length}</b></span><span>VOD<b>{broadcasts.filter(b=>b.kind==="recording").length}</b></span><span>Trailer<b>{broadcasts.filter(b=>b.kind==="trailer").length}</b></span></div><button type="button" className={s.primary} onClick={()=>setEditing({})}><PlusIcon size={17} aria-hidden="true"/>Add broadcast</button></div></section>
    <div className={s.matchCards} aria-label="Broadcast cards">{broadcasts.map((broadcast,index)=>{
      const recording=broadcast.kind==="recording",day=broadcastDay(d,broadcast),stage=d.event.archive!.stages.find(stage=>stage.id===broadcast.stageId),validVideo=/^[-\w]{11}$/.test(broadcast.videoId);
      return <article key={broadcast.id} className={`${s.matchCard} ${s.broadcastCard}`} aria-label={`Broadcast ${index+1}: ${broadcast.title||"Untitled broadcast"}`}>
        <header className={s.broadcastHeader}><span className={live.matchNumber}>{String(index+1).padStart(2,"0")}</span><span className={s.broadcastKind} data-kind={broadcast.kind}>{recording?<PlayIcon size={13} weight="fill" aria-hidden="true"/>:<BroadcastIcon size={14} aria-hidden="true"/>}{broadcast.kind==="trailer"?"Trailer":recording?"VOD":"Livestream"}</span></header>
        <div className={s.broadcastArtwork}>{validVideo?<Image src={`https://i.ytimg.com/vi/${broadcast.videoId}/mqdefault.jpg`} alt="" width={480} height={270} unoptimized/>:<BroadcastIcon size={36} aria-hidden="true"/>}</div>
        <div className={s.broadcastCopy}><h3 title={broadcast.title}>{broadcast.title||"Untitled broadcast"}</h3><p>{broadcast.channelName||"Channel not set"}</p><dl className={s.cardMeta}>{broadcast.kind!=="trailer"&&<div><dt>Day</dt><dd>{day??(broadcast.date?"—":"All days")}</dd></div>}<div><dt>Language</dt><dd>{broadcast.language||"Not set"}</dd></div>{broadcast.kind!=="trailer"&&<><div className={s.cardMetaWide}><dt>Date</dt><dd>{broadcast.date?<time dateTime={broadcast.date}>{formatEsportsDate(broadcast.date)}</time>:"All dates"}</dd></div><div className={s.cardMetaWide}><dt>Stage</dt><dd>{stage?.name??"All stages"}</dd></div></>}</dl></div>
        <footer><button type="button" aria-label={`Edit broadcast ${index+1}`} onClick={()=>setEditing({broadcast})}><PencilSimpleIcon size={16} aria-hidden="true"/>Edit</button><button type="button" aria-label={`Delete broadcast ${index+1}`} onClick={()=>setDeleting(broadcast)}><TrashIcon size={16} aria-hidden="true"/>Delete</button></footer>
      </article>;
    })}</div>
    {!broadcasts.length&&<div className={s.empty}>No broadcasts added.</div>}
    {editing&&<BroadcastDialog document={d} existing={editing.broadcast} container={container} onClose={()=>setEditing(null)} onApply={broadcast=>edit(value=>{
      value.event.checkpoint.broadcasts=value.event.checkpoint.broadcasts.filter(b=>b.id!==broadcast.id);
      value.event.trailers=(value.event.trailers??[]).filter(b=>b.id!==broadcast.id);
      if(broadcast.kind==="trailer"){value.event.trailers.push({id:broadcast.id,provider:"youtube",kind:"trailer",language:broadcast.language,videoId:broadcast.videoId,title:broadcast.title,channelName:broadcast.channelName});}else value.event.checkpoint.broadcasts.push(broadcast as MatchBroadcast);
    })}/>}
    <Dialog.Root open={Boolean(deleting)} onOpenChange={open=>{if(!open)setDeleting(null);}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.switchDialog} aria-describedby={undefined}><Dialog.Title>Delete broadcast?</Dialog.Title><div className={s.actions}><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close><button type="button" onClick={()=>{if(!deleting)return;edit(value=>{value.event.checkpoint.broadcasts=value.event.checkpoint.broadcasts.filter(b=>b.id!==deleting.id);value.event.trailers=value.event.trailers?.filter(b=>b.id!==deleting.id);});setDeleting(null);}}>Delete broadcast</button></div></Dialog.Content></Dialog.Portal></Dialog.Root>
  </>;
}

function BroadcastDialog({document:d,existing,container,onClose,onApply}:{document:StudioDocument;existing?:BmsdBroadcast;container?:HTMLElement|null;onClose:()=>void;onApply:(broadcast:BmsdBroadcast)=>void}) {
  const [value,setValue]=useState<BmsdBroadcast>(()=>existing?structuredClone(existing):{id:crypto.randomUUID(),provider:"youtube",language:"Hindi",videoId:"",title:"",channelName:"",kind:"live",stageId:d.stageId,date:d.matches.find(m=>m.stageId===d.stageId&&m.status==="live")?.date??d.event.archive!.stages.find(stage=>stage.id===d.stageId)?.startsOn??d.event.startsOn});
  const [link,setLink]=useState(existing?.videoId?`https://www.youtube.com/watch?v=${existing.videoId}`:"");
  const set=<K extends keyof BmsdBroadcast>(key:K,next:BmsdBroadcast[K])=>setValue(old=>({...old,[key]:next}));
  const videoId=youtubeVideoId(link);
  function apply() {
    if(!videoId){notify.error("Enter a valid YouTube URL.");return;}
    if(!value.title.trim()){notify.error("Enter a broadcast title.");return;}
    if(!value.language.trim()){notify.error("Enter a broadcast language.");return;}
    if(value.kind==="trailer"&&!value.channelName.trim()){notify.error("Enter the trailer channel.");return;}
    if(value.kind!=="trailer"&&value.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(value.date)||esportsIsoDay(value.date)!==value.date)){notify.error("Enter a valid broadcast date.");return;}
    onApply({...value,videoId,title:value.title.trim(),channelName:value.channelName.trim(),language:value.language.trim()});onClose();
  }
  return <Dialog.Root open onOpenChange={open=>{if(!open)onClose();}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.creationDialog} aria-describedby={undefined}><div className={s.importDialog}>
    <header className={s.creationHeader}><Dialog.Title>{existing?"Edit broadcast":"Add broadcast"}</Dialog.Title><Dialog.Close asChild><button type="button" aria-label="Close broadcast editor"><XIcon size={20} aria-hidden="true"/></button></Dialog.Close></header>
    <div className={s.creationBody}><div className={s.fields}>
      <EsportsSelect label="Type" value={value.kind} options={[{value:"live",label:"Livestream"},{value:"recording",label:"VOD / Recording"},{value:"trailer",label:"Trailer"}]} onValueChange={kind=>set("kind",kind as BmsdBroadcast["kind"])}/>
      {value.kind!=="trailer"&&<><EsportsSelect label="Stage" value={value.stageId??"all-stages"} options={[{value:"all-stages",label:"All stages"},...d.event.archive!.stages.map(stage=>({value:stage.id,label:stage.name}))]} onValueChange={id=>setValue(old=>({...old,stageId:id==="all-stages"?undefined:id,date:id==="all-stages"?undefined:stageDays(d,d.event.archive!.stages.find(s=>s.id===id)!)[0].date}))}/>
      <EsportsSelect label="Broadcast day" value={value.date??"all-days"} options={[{value:"all-days",label:"All stage days"},...(value.stageId?stageDays(d,d.event.archive!.stages.find(s=>s.id===value.stageId)!):[]).map(day=>({value:day.date,label:`Day ${day.day} · ${day.date.split("-").reverse().join("-")}`}))]} onValueChange={date=>set("date",date==="all-days"?undefined:date)}/>
      </>}<label>Language<input value={value.language} onChange={e=>set("language",e.target.value)}/></label>
      <label className={s.fullField}>YouTube URL<input autoFocus type="url" value={link} onChange={e=>setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=…"/></label>
      <label className={s.fullField}>Broadcast title<input value={value.title} onChange={e=>set("title",e.target.value)}/></label>
      <label className={s.fullField}>Channel<input value={value.channelName} onChange={e=>set("channelName",e.target.value)}/></label>
    </div>{videoId&&<iframe className={s.broadcastPreview} title={value.title||"Broadcast preview"} src={`https://www.youtube-nocookie.com/embed/${videoId}`} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}</div>
    <footer className={s.creationFooter}><Dialog.Close asChild><button type="button">Cancel</button></Dialog.Close><button type="button" className={s.primary} onClick={apply}>{existing?"Apply changes":"Add broadcast"}</button></footer>
  </div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
