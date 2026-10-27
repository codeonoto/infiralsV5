import type { EventBadge } from "@/lib/esports/event-badge";
import { eventBadgeStyle } from "@/lib/esports/event-badge";
import s from "./completed-event-list.module.css";
export function EventCustomTags({tags}:{tags?:EventBadge[]}){
  return <>{tags?.map(tag=><span key={tag.label.toLowerCase()} className={s.eventStatus} data-tag="custom" style={eventBadgeStyle(tag)}>{tag.label}</span>)}</>;
}
