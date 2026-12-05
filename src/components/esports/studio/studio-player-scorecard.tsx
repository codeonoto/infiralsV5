"use client";

import { useState } from "react";
import { CaretLeftIcon, CaretRightIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import type { Competition, CompetitionTeam } from "@/lib/esports/competition";
import {
  scorecardPlayerKey, scorecardPlayerMetrics, scorecardPlayerValue,
  type ScorecardPlayerEdits, type ScorecardPlayerMetric,
} from "@/lib/esports/competition-player-scorecard";
import { competitionMetricLabel } from "@/lib/esports/competition-stat-filters";
import { EsportsSelect } from "../esports-select";
import { StudioEditorButton, StudioEditorCard } from "./studio-editor-ui";
import { StudioPlayerScorecardImport } from "./studio-player-scorecard-import";
import styles from "./studio-competition-editor.module.css";

export function StudioPlayerScorecard({ matchId, teams, rows, edits, onEdit, onImport, disabled }: {
  matchId: string;
  teams: CompetitionTeam[];
  rows: Map<string, NonNullable<Competition["statistics"]>[number]>;
  edits: ScorecardPlayerEdits;
  onEdit: (teamId: string, playerId: string, field: ScorecardPlayerMetric, value: string) => void;
  onImport: (edits: ScorecardPlayerEdits) => void;
  disabled: boolean;
}) {
  const [teamId, setTeamId] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const teamIndex = Math.max(0, teams.findIndex(row => row.id === teamId));
  const team = teams[teamIndex];
  const players = team?.roster.filter(player => !player.isStaff) ?? [];
  const canImport = teams.some(row => row.roster.some(player => !player.isStaff));
  return <div className={styles.scorecardPane}>
    <StudioEditorCard title="Player entry" actions={canImport && <StudioEditorButton disabled={disabled}
      aria-expanded={importOpen} onClick={() => { setImportOpen(!importOpen); setImportStatus(""); }}>
      <UploadSimpleIcon size={16} aria-hidden="true"/>Import player stats
    </StudioEditorButton>}>
      {team ? <div className={styles.scorecardFilters}>
        <EsportsSelect label="Team" value={team.id} options={teams.map(row => ({ value: row.id, label: row.name }))}
          onValueChange={setTeamId} disabled={disabled} menuAppearance="profile"/>
        {teams.length > 1 && <div className={styles.scorecardActions} aria-label="Browse teams">
          <StudioEditorButton iconOnly aria-label="Previous team" disabled={disabled || teamIndex === 0} onClick={() => setTeamId(teams[teamIndex - 1].id)}>
            <CaretLeftIcon size={16} aria-hidden="true"/>
          </StudioEditorButton>
          <span aria-live="polite">{teamIndex + 1} of {teams.length}</span>
          <StudioEditorButton iconOnly aria-label="Next team" disabled={disabled || teamIndex === teams.length - 1} onClick={() => setTeamId(teams[teamIndex + 1].id)}>
            <CaretRightIcon size={16} aria-hidden="true"/>
          </StudioEditorButton>
        </div>}
      </div> : <p>Add the participating teams to this match.</p>}
      {importStatus && <p role="status">{importStatus}</p>}
    </StudioEditorCard>
    {importOpen && <StudioPlayerScorecardImport matchId={matchId} teams={teams} disabled={disabled} onApply={batch => {
      onImport(batch);
      setImportStatus(batch.size + (batch.size === 1 ? " player row added to the scorecard." : " player rows added to the scorecard."));
      setImportOpen(false);
    }}/>}
    {team && (players.length ? <div className={styles.playerFields} aria-label={team.name + " player stats"}>
      {players.map(player => {
        const key = scorecardPlayerKey(team.id, player.id);
        const metrics = rows.get(key)?.metrics;
        const pending = edits.get(key)?.metrics;
        return <fieldset key={key} className={styles.playerRow}>
          <legend>{player.name}</legend>
          <div>
            {scorecardPlayerMetrics.map(field => {
              const label = competitionMetricLabel(field);
              const value = pending?.[field] ?? String(metrics?.[field] ?? "");
              const invalid = pending?.[field] !== undefined && Number.isNaN(scorecardPlayerValue(value));
              return <label key={field}><span>{label}</span>
                <input aria-label={player.name + " " + label} inputMode="numeric" disabled={disabled} aria-invalid={invalid}
                  value={value} onChange={input => onEdit(team.id, player.id, field, input.target.value)}/>
              </label>;
            })}
          </div>
        </fieldset>;
      })}
    </div> : <StudioEditorCard><p>Add this team’s players under Teams &amp; rosters.</p></StudioEditorCard>)}
  </div>;
}
