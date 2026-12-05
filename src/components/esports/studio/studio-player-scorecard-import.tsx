"use client";

import { useState } from "react";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import type { CompetitionTeam } from "@/lib/esports/competition";
import { scorecardPlayerMetrics, type ScorecardPlayerEdits } from "@/lib/esports/competition-player-scorecard";
import { competitionMetricLabel } from "@/lib/esports/competition-stat-filters";
import { playerScorecardTemplate, readPlayerScorecardCsv } from "@/lib/esports/player-scorecard-csv";
import { downloadStudioFile } from "./studio-match-editor";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorNotice, StudioEditorTable, StudioFilePicker } from "./studio-editor-ui";
import styles from "./studio-competition-editor.module.css";

export function StudioPlayerScorecardImport({ matchId, teams, disabled, onApply }: {
  matchId: string;
  teams: CompetitionTeam[];
  disabled: boolean;
  onApply: (edits: ScorecardPlayerEdits) => void;
}) {
  const [text, setText] = useState("");
  const [filename, setFilename] = useState("");
  const [error, setError] = useState("");
  const [review, setReview] = useState<ScorecardPlayerEdits | null>(null);
  const [reading, setReading] = useState(false);
  const locked = disabled || reading;

  function update(value: string, file = "") {
    setText(value);
    setFilename(file);
    setReview(null);
    setError("");
  }
  function reviewRows() {
    try { setReview(readPlayerScorecardCsv(text, matchId, teams)); setError(""); }
    catch (reason) {
      setReview(null);
      setError(reason instanceof Error ? reason.message : "Could not read the player stats.");
    }
  }
  return <StudioEditorCard title="Import player stats" actions={<>
    <StudioEditorButton disabled={locked} onClick={() =>
      downloadStudioFile(matchId + "-player-stats.csv", playerScorecardTemplate(matchId, teams))}>
      <DownloadSimpleIcon size={16} aria-hidden="true"/>Download roster CSV
    </StudioEditorButton>
    <StudioFilePicker label="Upload player CSV" accept=".csv,text/csv" disabled={locked} onFile={async file => {
      update("");
      if (file.size > 1024 * 1024) { setError("Use a player stats file smaller than 1 MB."); return; }
      setReading(true);
      try { update(await file.text(), file.name); }
      catch { setError("Could not read the CSV."); }
      finally { setReading(false); }
    }}/>
  </>}>
    <StudioEditorField label="Paste player rows" hint="Paste the header and rows from your spreadsheet. Blank cells leave existing stats in place. Enter 0 to record zero.">
      <textarea value={text} rows={4} disabled={locked} onChange={event => update(event.target.value)}/>
    </StudioEditorField>
    {filename && <p role="status">{filename} loaded.</p>}
    {error && <StudioEditorNotice error>{error}</StudioEditorNotice>}
    <div className={styles.scorecardActions}>
      <StudioEditorButton disabled={locked || !text.trim()} onClick={reviewRows}>Review player rows</StudioEditorButton>
      {review && <StudioEditorButton emphasis="primary" disabled={locked} onClick={() => onApply(review)}>Apply player rows</StudioEditorButton>}
    </div>
    {review && <>
      <p role="status">{review.size} {review.size === 1 ? "player row" : "player rows"} ready to apply.</p>
      <StudioEditorTable label="Player import preview" className={styles.importPreview}>
        <table><thead><tr><th scope="col">Player</th><th scope="col">Team</th>{scorecardPlayerMetrics.map(field =>
          <th key={field} scope="col">{competitionMetricLabel(field)}</th>)}</tr></thead>
          <tbody>{Array.from(review, ([key, row]) => {
            const team = teams.find(item => item.id === row.teamId);
            const player = team?.roster.find(item => item.id === row.playerId);
            return <tr key={key}><th scope="row">{player?.name}</th><td>{team?.name}</td>
              {scorecardPlayerMetrics.map(field => <td key={field}>{row.metrics[field] ?? "—"}</td>)}
            </tr>;
          })}</tbody>
        </table>
      </StudioEditorTable>
    </>}
  </StudioEditorCard>;
}
