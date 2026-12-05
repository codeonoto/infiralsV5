import { UsersThreeIcon } from "@phosphor-icons/react";
import { orderEventRoster } from "@/lib/esports/event-archive";
import type { EventRosterMember } from "@/lib/esports/types";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { EsportsEmptyState } from "./esports-empty-state";
import s from "./event-archive.module.css";

export function EventRoster({ players,onInspect,className }: { players:EventRosterMember[]; onInspect?:(player:EventRosterMember)=>void; className?:string }) {
  const ordered = orderEventRoster(players);
  const playing = ordered.filter(player => !player.isStaff);
  const staff = ordered.filter(player => player.isStaff);
  const rosterClass = className ? `${s.roster} ${className}` : s.roster;
  if (!players.length) return <section className={rosterClass} aria-label="Event roster"><EsportsEmptyState compact title="Roster pending"/></section>;
  const name = (player:EventRosterMember) => <strong>{onInspect
    ? <EsportsReportTrigger onClick={() => onInspect(player)}>{player.name}</EsportsReportTrigger> : player.name}</strong>;
  return <section className={rosterClass} aria-label="Event roster">
    <div className={s.rosterHeading}><h3>Event roster</h3><span><UsersThreeIcon size={16} aria-hidden="true"/>{playing.length} players</span></div>
    <ul className={s.rosterGrid}>{playing.map(player => {
      const role = !/^player$/i.test(player.role) && (!player.isIgl || !/^igl$/i.test(player.role)) ? player.role : "";
      const labels = [player.isIgl && "IGL", role].filter(Boolean).join(" · ");
      return <li key={player.id} data-igl={player.isIgl || undefined}>
        {name(player)}{labels && <span title={labels}>{labels}</span>}
      </li>;
    })}</ul>
    {staff.length > 0 && <ul className={s.staff}>{staff.map(player => <li key={player.id}>{name(player)}{player.role && <span>{player.role}</span>}</li>)}</ul>}
  </section>;
}
