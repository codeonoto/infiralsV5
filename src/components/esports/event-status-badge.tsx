import type { EventBadge } from "@/lib/esports/event-badge";
import s from "./completed-event-list.module.css";
export function EventStatusBadge({status,live=false}:{status:string;badge?:EventBadge;live?:boolean}){
  // Legacy badge data cannot override the fixed lifecycle label or palette.
  return <span className={s.eventStatus} data-tag={live?"live":status.toLowerCase()}>{!live&&<i aria-hidden="true"/>}{live?"LIVE":status}</span>;
}
