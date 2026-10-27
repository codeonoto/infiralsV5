import type {CompletedEsportsEvent,ScheduledEsportsEvent} from '@/lib/esports/types';
import {formatEsportsDate} from '@/lib/esports/date-time';
import {EventTrailers} from './event-trailers';
import s from './upcoming-event-overview.module.css';

export function UpcomingEventOverview({event}:{event:CompletedEsportsEvent|ScheduledEsportsEvent}){
 const record='checkpoint' in event?event:null,scheduled='overview' in event?event as ScheduledEsportsEvent:null;
 const venue=record?.checkpoint.venue??(event as ScheduledEsportsEvent).venue;
 const teams=record?.plannedCounts?.teams??record?.archive?.teams.length??(event as ScheduledEsportsEvent).teamCount;
 const registered=record?.archive?.teams.length;

 const dates=record?record.datesLabel??`${formatEsportsDate(record.startsOn)} – ${formatEsportsDate(record.endsOn)}`:(event as ScheduledEsportsEvent).dates;
 const organizers=record?.archive?.organizers??event.organizers??[];
 return <><section className={s.overview} aria-labelledby="upcoming-overview-title">
  <header><h2 id="upcoming-overview-title">Event overview</h2><span>Upcoming</span></header>
  <div className={s.content}><p className={s.intro}>{scheduled?.overview??record?.coverageNote??'The field is taking shape. Follow the schedule and participating teams here.'}</p>
   <dl className={s.facts}>{[['Dates',dates],['Venue',venue],['Prize pool',event.prizePool],['Teams',teams?`${teams}${registered!==undefined?` · ${registered} listed`:''}`:'To be confirmed']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
   {organizers.length>0&&<p className={s.organizers}>Organized by <strong>{organizers.join(' · ')}</strong></p>}
   {!!scheduled?.formatNotes?.length&&<ul className={s.notes}>{scheduled.formatNotes.map(note=><li key={note}>{note}</li>)}</ul>}
   <footer><p>Standings and results will appear once play begins.</p></footer>


  </div>
 </section><EventTrailers event={event}/></>;
}
