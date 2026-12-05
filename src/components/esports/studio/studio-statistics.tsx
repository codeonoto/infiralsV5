"use client";

import { useMemo, useState } from "react";
import { archivePlayerStats, initialArchiveFilters, selectArchiveMatches } from "@/lib/esports/event-archive";
import { projectStudioEvent, studioStandings, type StudioDocument } from "@/lib/esports/studio-model";
import { studioGlobalStatistics } from "@/lib/esports/studio-statistics";
import type { StudioTeamSource } from "@/lib/esports/studio-team-import";
import { StudioEditorButton } from "./studio-editor-ui";
import { StudioStatsExplorer, type StudioStatRow } from "./studio-stats-explorer";
import css from "./studio-competition-editor.module.css";

export function StudioStatistics({ documents, sources, game, document: draft, onEditMatches }: {
  document: StudioDocument; onEditMatches: () => void; documents: StudioDocument[]; sources: StudioTeamSource[]; game: string;
}) {
  const [scope, setScope] = useState<"event" | "game">("event");
  const current = useMemo(() => {
    const archive = projectStudioEvent(draft, new Date().toISOString()).archive!;
    const players: StudioStatRow[] = archive.stages.flatMap(stage => {
      const filters = { ...initialArchiveFilters(archive), stageId: stage.id };
      return archivePlayerStats(archive, selectArchiveMatches(archive,filters),filters).map(player => ({
        id:player.id, teamId:player.teamId, name:player.name, team:player.team?.name, stageId:stage.id,
        metrics:{ "Matches":player.played, "Eliminations":player.finish, "Average":player.average },
      }));
    });
    const teams: StudioStatRow[] = archive.stages.flatMap(stage => studioStandings(draft, stage.id).map(row => ({
      id:row.id, teamId:row.id, name:row.team, stageId:stage.id,
      metrics:{ "Matches":row.played, "Wins":row.wins, "Eliminations":row.eliminations, "Placement points":row.placement, "Total points":row.points },
    })));
    return { players, teams, stages: archive.stages.map(stage => ({value:stage.id,label:stage.name})),
      teamOptions: archive.teams.map(team => ({value:team.id,label:team.name})) };
  }, [draft]);
  const across = useMemo(() => {
    if (scope !== "game") return null;
    const summary = studioGlobalStatistics(documents,sources,game);
    return {
      teams: summary.teams.map(row => ({ id:row.id, name:row.name, metrics:{
        "Events":row.events, "Matches":row.played, "Wins":row.wins, "Eliminations":row.eliminations, "Total points":row.points,
      } })),
      players: summary.players.map(row => ({ id:row.id, name:row.name, team:row.team, metrics:{
        "Events":row.events, "Reported matches":row.played, "Eliminations":row.eliminations,
      } })),
    };
  }, [scope, documents, sources, game]);
  return <StudioStatsExplorer key={scope} name={across ? game : draft.event.id} onEditMatches={onEditMatches}
      players={across?.players ?? current.players} teams={across?.teams ?? current.teams}
      stages={across ? [] : current.stages} teamOptions={across ? [] : current.teamOptions}
      scopeNote={across ? "Totals include recorded results across this game. Linked player and team identities combine across events." : undefined}
      scopeActions={
      <div className={css.statsActions} role="group" aria-label="Statistics scope">
        <StudioEditorButton aria-pressed={scope === "event"} onClick={() => setScope("event")}>This event</StudioEditorButton>
        <StudioEditorButton aria-pressed={scope === "game"} onClick={() => setScope("game")}>Across events</StudioEditorButton>
      </div>}/>;
}
