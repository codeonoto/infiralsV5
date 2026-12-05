"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Competition } from "@/lib/esports/competition";
import { competitionRoster } from "@/lib/esports/competition-roster";
import { esportsHref } from "@/lib/esports/section-navigation";
import type { GameId } from "@/lib/esports/types";
import { CompetitionTeamName } from "./competition-team-name";
import { EventRoster } from "./event-roster";
import { EsportsSelect } from "./esports-select";
import { EsportsEditorialLink } from "./esports-editorial-link";
import { EsportsFrameDivider, EsportsSectionFrame } from "./esports-section-frame";
import { EsportsSectionSearch } from "./esports-section-search";
import { CompetitionReportDialog, type CompetitionReport } from "./competition-report-dialog";
import { EsportsReportTrigger } from "./esports-report-trigger";
import archive from "./event-archive.module.css";
import frame from "./esports-section-frame.module.css";
import { EsportsEmptyState } from "./esports-empty-state";
import styles from "./competition-event-layout.module.css";

type LineupEvent = Pick<Competition,"game" | "id" | "name" | "media" | "teams" | "showTeamFlags"> & {
  stages: Pick<Competition["stages"][number],"id" | "name" | "groups">[];
};

export function EsportsLineups({ game, events, selected, path, event }: {
  game:GameId; events:{id:string;label:string}[]; selected:string; path?:string; event?:LineupEvent;
}) {
  const router=useRouter();
  const [search,setSearch]=useState("");
  const [stageId,setStageId]=useState("");
  const [report,setReport]=useState<CompetitionReport>();
  const rosters = event?.teams.filter(team => team.roster.length > 0) ?? [];
  const rosterIds = new Set(rosters.map(team => team.id));
  const stages = (event?.stages ?? []).flatMap(stage => {
    const teams = new Set(stage.groups?.flatMap(group => group.teamIds).filter(id => rosterIds.has(id)));
    return teams.size ? [{ value:stage.id, label:stage.name, teams }] : [];
  });
  const stage = stages.find(option => option.value === stageId);
  const detailStage = stage ?? (stages.length === 1 ? stages[0] : undefined);
  const query = search.trim().toLowerCase();
  const teams = rosters.filter(team => (!stage || stage.teams.has(team.id)) &&
    [team.name,team.code,...team.roster.map(player=>player.name)].some(name=>name?.toLowerCase().includes(query)));
  return <EsportsSectionFrame title="Lineups"
    action={path && <EsportsEditorialLink href={`${path}?tab=teams`}>Open event rosters</EsportsEditorialLink>}>
    {events.length > 0 && <>
      <div className={frame.controls} role="group" aria-label="Lineup filters">
        <EsportsSelect label="Event" value={selected} options={events.map(item=>({value:item.id,label:item.label}))}
          onValueChange={id=>router.push(esportsHref(game,"lineups",{event:id}),{scroll:false})}/>
        {stages.length > 1 && <EsportsSelect label="Stage" value={stage?.value ?? ""}
          options={[{value:"",label:"All stages"},...stages]} onValueChange={setStageId}/>}
        {detailStage && <EsportsReportTrigger onClick={() => setReport({entity:{kind:"stage",id:detailStage.value,label:detailStage.label}})}>Stage details</EsportsReportTrigger>}
        <EsportsSectionSearch label="Search teams or players" placeholder="Team, player or short code"
          value={search} onValueChange={setSearch}/>
        <span className={frame.filterCount} aria-live="polite">{teams.length} {teams.length === 1 ? "team" : "teams"}</span>
      </div>
      <EsportsFrameDivider />
    </>}
    {event && teams.length ? <div className={`${archive.teamGrid} ${frame.lineups}`}>{teams.map(team=><section key={team.id} className={`${archive.teamCard} ${styles.rosterCard}`}>
      <header><CompetitionTeamName event={event} id={team.id} onInspect={id => setReport({teamId:id,stageId:stageId,label:team.name,rosterFirst:true})}/>{team.code && <span>{team.code}</span>}</header>
      {team.qualification && <p className={archive.teamSeed}>{team.qualification}</p>}
      <EventRoster players={competitionRoster(team)} onInspect={player => setReport({entity:{
        kind:"player",id:player.id,teamId:team.id,label:player.name,stageId:stage?.value,
      }})}/>
    </section>)}</div> : <EsportsEmptyState announce title={search.trim() ? "No matching teams" : "No rosters yet"}
      description={search.trim() ? "Try a different team name." : events.length ? "No rosters have been published for this event." : "No rosters have been published for this game."}/>}
    {event && report && <CompetitionReportDialog scope={event} initial={report} matchesPath={path ? path + "?tab=matches" : undefined}
      onClose={() => setReport(undefined)}/>}
  </EsportsSectionFrame>;
}
