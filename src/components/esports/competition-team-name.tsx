import { UsersThreeIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import { EventLogo } from "./event-logo";
import { TeamNationalityFlag } from "./team-nationality-flag";
import s from "./event-archive.module.css";

export function CompetitionTeamName({ event,id,onInspect }: {
  event: Pick<Competition,"teams" | "media" | "game" | "showTeamFlags">;
  id: string | null; onInspect?: (id:string) => void;
}) {
  const team = event.teams.find(item => item.id === id);
  const logo = id ? event.media?.teamLogos?.[id] : undefined;
  const content = <>
    <TeamNationalityFlag countryCode={team?.countryCode} visible={competitionShowsTeamFlags(event)}/>
    <span className={s.logo} data-team-logo style={logo && team?.logoBackground ? { background: team.logoBackground } : undefined}>{logo ? <EventLogo src={logo} width={36} height={36}/>
      : <UsersThreeIcon size={20} aria-hidden="true"/>}</span>
    <span>{team?.name ?? "TBD"}</span>
  </>;
  return onInspect && team ? <button type="button" className={s.teamName} aria-haspopup="dialog" onClick={() => onInspect(team.id)}>{content}</button>
    : <span className={s.teamName}>{content}</span>;
}
