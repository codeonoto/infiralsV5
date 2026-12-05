import type { CompletedEsportsEvent, ScheduledEsportsEvent } from "@/lib/esports/types";
import { EventTrailers } from "./event-trailers";
import { EventOverviewPanel } from "./event-overview-section";
import { ArchiveEventScoring } from "./event-scoring";
import s from "./upcoming-event-overview.module.css";

export function UpcomingEventOverview({ event }: { event: CompletedEsportsEvent | ScheduledEsportsEvent }) {
  const notes = "checkpoint" in event ? undefined : event.formatNotes;
  return <>
    {notes?.length ? <EventOverviewPanel title="Format notes"><ul className={s.notes}>
      {notes.map(note => <li key={note}>{note}</li>)}
    </ul></EventOverviewPanel> : null}
    {"checkpoint" in event && <ArchiveEventScoring archive={event.archive}/>}
    <EventTrailers event={event}/>
  </>;
}
