"use client";
import { useState } from "react";
import { StudioDialog } from "./studio-dialog";
import { ArrowCounterClockwiseIcon,TrashIcon } from "@phosphor-icons/react";
import { esportsGames } from "@/lib/esports/types";
import type { StudioAccess } from "@/lib/esports/studio-server";
import { eventDaysRemaining,eventExpiry } from "@/lib/esports/event-retention";
import { formatEsportsDateTime } from "@/lib/esports/date-time";
import s from "./studio.module.css";

export function StudioDeletedEvents({events,now,busy,onRestore,onForceDelete,container}:{container?:HTMLElement|null;onForceDelete?:(id:string,revision:number)=>void;events:NonNullable<StudioAccess["deleted"]>;now:number;busy:boolean;onRestore:(id:string,revision:number)=>void}){
 const [deleting,setDeleting]=useState<NonNullable<StudioAccess["deleted"]>[number]|null>(null);
 return <><section className={s.deletedPage} aria-labelledby="deleted-events-heading"><header className={s.panelHeader}><h2 id="deleted-events-heading">Deleted events</h2><span>{events.length} events</span></header><p className={s.deletedNotice}>Restore an event within 28 days of deletion. After that, its saved event data and history are permanently removed. Cleanup runs automatically every 15 minutes.</p><div className={s.deletedList}>{events.map(event=>{
  const remaining=eventDaysRemaining(event.at,now),expired=eventExpiry(event.at)<=now;
  return <article className={s.deletedCard} key={event.id}><header><TrashIcon size={22} aria-hidden="true"/><div><h3>{event.name}</h3><span>{esportsGames.find(game=>game.id===event.game)?.label??"Esports"}</span></div><strong data-expired={expired}>{expired?"Restore period ended":`${remaining} ${remaining===1?"day":"days"} remaining`}</strong></header><dl><div><dt>Deleted</dt><dd>{formatEsportsDateTime(event.at)}</dd></div><div><dt>Restore deadline</dt><dd>{formatEsportsDateTime(eventExpiry(event.at))}</dd></div></dl><footer><p>{expired?"Waiting for automatic cleanup.":"Stages, results and history can be restored together."}</p><button type="button" disabled={busy||expired} onClick={()=>onRestore(event.id,event.revision)}><ArrowCounterClockwiseIcon size={17} aria-hidden="true"/>Restore event</button>{onForceDelete&&<button type="button" disabled={busy} onClick={()=>setDeleting(event)}><TrashIcon size={17} aria-hidden="true"/>Force delete</button>}</footer></article>;
 })}</div>{!events.length&&<div className={s.empty}>No deleted events.</div>}</section>{deleting&&<StudioDialog title="Permanently delete event?" container={container} onClose={()=>setDeleting(null)} applyLabel="Permanently delete" disabled={busy} onApply={()=>onForceDelete?.(deleting.id,deleting.revision)}><p>Delete “{deleting.name}” and its saved stages, results and history now. This cannot be restored. Shared images and authored news remain.</p></StudioDialog>}</>;
}
