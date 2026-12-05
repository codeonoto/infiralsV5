"use client";

import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { DownloadSimpleIcon, MagnifyingGlassIcon, PencilSimpleIcon, PlusIcon, SlidersHorizontalIcon, TreeStructureIcon, UploadSimpleIcon, UserIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { Competition, CompetitionFixture, CompetitionSeries, CompetitionStage } from "@/lib/esports/competition";
import { applyScorecardPlayerEdits, scorecardPlayerKey, scorecardPlayerRows, scorecardPlayerValue,
  type ScorecardPlayerEdits, type ScorecardPlayerMetric,
} from "@/lib/esports/competition-player-scorecard";
import { csvScoreRows, scorecardCsvColumns } from "@/lib/esports/scorecard-csv";
import { csvCell } from "@/lib/esports/studio-match-csv";
import { competitionStageBoards, scorecardStandings } from "@/lib/esports/competition-standings";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { downloadStudioFile } from "./studio-match-editor";
import { EsportsSelect } from "../esports-select";
import { StudioQualificationSetup } from "./studio-qualification-setup";
import { CompetitionStandings, CompetitionTable, CompetitionTeamName } from "../competition-presentation";
import { StudioDialog } from "./studio-dialog";
import { StudioCompetitionMatch, StudioCompetitionStage, StudioSeriesResult } from "./studio-competition-setup";
import { StudioStageStandingsSettings } from "./studio-outcome-colors";
import { StudioResultsImport } from "./studio-results-import";
import { StudioEditorButton, StudioEditorCard, StudioEditorDetails, StudioEditorField, StudioEditorNotice, StudioEditorTable, StudioEditorToggle, StudioFilePicker } from "./studio-editor-ui";
import { StudioMatchGrid, StudioStageOverview, type StudioMatchEntry } from "./studio-match-cards";
import { StudioPlayerScorecard } from "./studio-player-scorecard";
import styles from "./studio-competition-editor.module.css";
import navigation from "./studio-navigation-control.module.css";

type Score = Competition["brMatches"][number]["results"][number];
type ScorecardTab = "teams" | "players";
const scorecardTabs = [
  { id: "teams", label: "Team results", Icon: UsersThreeIcon },
  { id: "players", label: "Player stats", Icon: UserIcon },
] as const;

type Fields = <K extends keyof Competition>(field: K, value: Competition[K]) => void;

function numberText(value: number | null | undefined) {
  return value !== null && value !== undefined && Number.isFinite(value) ? value : "";
}

function readNumber(value: string, optional = false) {
  if (!value) return optional ? null : Number.NaN;
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : Number.NaN;
}

function scoreError(row: Score, rows: Score[]) {
  if (!Number.isInteger(row.placement) || row.placement < 1 || row.placement > rows.length) return `Use a place from 1 to ${rows.length}.`;
  if (rows.filter(other => other.placement === row.placement).length > 1) return "Place is already used.";
  if (!Number.isInteger(row.eliminations) || row.eliminations < 0 || row.eliminations > 200) return "Use 0 to 200 eliminations.";
  if (row.points !== null && (!Number.isInteger(row.points) || row.points < 0 || row.points > 1_000_000)) return "Enter whole points or leave blank.";
  return "";
}

export function PilotMatchScores({ event, change, busy, container, gamePresets, onImport, playerStats }: {
  event: Competition; change: Fields; busy: boolean; container: HTMLElement | null; gamePresets?: boolean; onImport?: (document: Competition) => void;
  playerStats?: { ready: boolean; feedback: ReactNode; load: () => void; apply: (document: Competition) => void };
}) {
  const tabsId = useId();
  const [stageId, setStageId] = useState("");
  const [selected, setSelected] = useState<{ id: string; rows: Score[] } | null>(null);
  const [scorecardTab, setScorecardTab] = useState<ScorecardTab>("teams");
  const [playerTabOpened, setPlayerTabOpened] = useState(false);
  const [playerEdits, setPlayerEdits] = useState<ScorecardPlayerEdits>(new Map());
  const [applyError, setApplyError] = useState("");
  const [teamSearch, setTeamSearch] = useState("");
  const [incompleteOnly, setIncompleteOnly] = useState(false);
  const [teamImportOpen, setTeamImportOpen] = useState(false);
  const [teamImportApplied, setTeamImportApplied] = useState(false);
  const [teamCsvReading, setTeamCsvReading] = useState(false);
  const teamFileRequest = useRef(0);
  const [stageDialog, setStageDialog] = useState<{ stage?: CompetitionStage } | null>(null);
  const [showProgression,setShowProgression] = useState(false);
  const [newMatch, setNewMatch] = useState(false);
  const [schedule, setSchedule] = useState<CompetitionFixture | CompetitionSeries | null>(null);
  const [cancelFixture, setCancelFixture] = useState<CompetitionFixture | null>(null);
  const [viewBoard, setViewBoard] = useState<NonNullable<Competition["matchStandings"]>[number] | null>(null);
  const [series, setSeries] = useState<CompetitionSeries | null>(null);
  const [paste, setPaste] = useState("");
  const [pasteError, setPasteError] = useState("");
  const [scoreFile, setScoreFile] = useState("");
  const [showImport, setShowImport] = useState(false);
  const stage = event.stages.find(item => item.id === stageId)
    ?? event.stages.findLast(item => event.brMatches.some(match => match.stageId === item.id))
    ?? event.stages.at(-1);
  const matches = event.brMatches.filter(match => match.stageId === stage?.id);
  const pointsBoards = new Map(event.matchStandings?.filter(board => board.stageId === stage?.id).map(board => [board.id, board]));
  const fixtures = event.fixtures?.filter(fixture => fixture.stageId === stage?.id && fixture.match && !matches.some(match => match.id === fixture.id)) ?? [];
  const scheduled = selected && fixtures.find(fixture => fixture.id === selected.id);
  const draftScorecard: Competition["brMatches"][number] | null = scheduled?.match ? {
    id: scheduled.id, stageId: scheduled.stageId, startsAt: scheduled.startsAt, sourceUrl: scheduled.sourceUrl,
    map: scheduled.match.map, number: scheduled.match.number, expectedTeams: scheduled.match.teamIds.length,
    results: [],
  } : null;
  const match = selected && (matches.find(item => item.id === selected.id) ?? draftScorecard);
  const scorecardDate = match && (match.playedOn || match.startsAt);
  const previousScores = new Map(match?.results.map(row => [row.teamId, row]));
  const validateRow = (row: Score, rows: Score[]) => {
    const previous = previousScores.get(row.teamId);
    if (!stage?.scoring && previous?.points != null && !Number.isFinite(row.points) &&
        (previous.placement !== row.placement || previous.eliminations !== row.eliminations))
      return "Enter the corrected points for this result.";
    return scoreError(row, rows);
  };
  const stageSeries = event.series.filter(item => item.stageId === stage?.id);
  const canEnterScores = !busy && event.status !== "upcoming" && event.status !== "cancelled";
  const teams = new Map(event.teams.map(team => [team.id, team]));
  const mapCounts = new Map<string, number>();
  for (const card of matches) mapCounts.set(card.map, (mapCounts.get(card.map) ?? 0) + 1);
  const matchLabel = (item: Competition["brMatches"][number]) => `Match ${item.number ?? matches.indexOf(item) + 1} · ${item.map}`;
  const teamRows = selected?.rows.map(row => ({
    row, label: teams.get(row.teamId)?.name ?? row.teamId, error: validateRow(row, selected.rows),
  })) ?? [];
  const incomplete = teamRows.filter(item => item.error).length;
  const invalidRows = incomplete > 0;
  const shownTeams = teamRows.filter(({ row, label, error }) => (!incompleteOnly || error) &&
    (label + " " + (teams.get(row.teamId)?.code ?? "")).toLowerCase().includes(teamSearch.trim().toLowerCase()));
  const correctedRows = selected?.rows.filter(row => {
    const previous = previousScores.get(row.teamId);
    return previous && (previous.placement !== row.placement || previous.eliminations !== row.eliminations || previous.points !== row.points);
  }) ?? [];
  const invalidPlayers = [...playerEdits.values()].some(row =>
    Object.values(row.metrics).some(value => Number.isNaN(scorecardPlayerValue(value))));
  function close() {
    teamFileRequest.current++;
    setSelected(null); setPaste(""); setPasteError(""); setScoreFile("");
    setScorecardTab("teams"); setPlayerTabOpened(false); setPlayerEdits(new Map()); setApplyError("");
    setTeamSearch(""); setIncompleteOnly(false); setTeamImportOpen(false); setTeamImportApplied(false); setTeamCsvReading(false);
  }
  function selectTab(tab: ScorecardTab) {
    setScorecardTab(tab);
    if (tab === "players") {
      setPlayerTabOpened(true);
      playerStats?.load();
    }
  }
  function editPlayer(teamId: string, playerId: string, field: ScorecardPlayerMetric, value: string) {
    const key = scorecardPlayerKey(teamId, playerId);
    setApplyError("");
    setPlayerEdits(previous => {
      const pending = new Map(previous);
      pending.set(key, { teamId, playerId, metrics: { ...previous.get(key)?.metrics, [field]: value } });
      return pending;
    });
  }
  function importPlayers(batch: ScorecardPlayerEdits) {
    setApplyError("");
    setPlayerEdits(previous => {
      const pending = new Map(previous);
      for (const [key, row] of batch) pending.set(key, { ...row, metrics: { ...pending.get(key)?.metrics, ...row.metrics } });
      return pending;
    });
  }
  function applyScorecard() {
    if (!match || !selected || invalidRows || invalidPlayers || playerEdits.size > 0 && !playerStats?.ready) return;
    const next = { ...match, results: selected.rows };
    const brMatches = draftScorecard ? [...event.brMatches, next] : event.brMatches.map(item => item.id === match.id ? next : item);
    try {
      const statistics = playerEdits.size ? applyScorecardPlayerEdits(event, next, playerEdits) : event.statistics;
      if (statistics !== event.statistics) playerStats?.apply({ ...event, brMatches, statistics });
      else if (selected.rows !== match.results) change("brMatches", brMatches);
      close();
    } catch (error) {
      setApplyError(error instanceof Error ? error.message : "Could not apply the scorecard.");
    }
  }
  function addMatch(entry: CompetitionFixture | CompetitionSeries) {
    if ("label" in entry) change("fixtures", schedule ? event.fixtures?.map(row => row.id === entry.id ? entry : row) : [...(event.fixtures ?? []), entry]);
    else change("series", schedule ? event.series.map(row => row.id === entry.id ? entry : row) : [...event.series, entry]);
    setNewMatch(false);
    setSchedule(null);
  }
  function applyPaste() {
    if (!selected || !match) return;
    const lines = paste.replace(/(?:\r?\n)+$/, "").split(/\r?\n/);
    let parsed: string[][];
    try {
      parsed = lines[0].includes(",") && !lines[0].includes("\t")
        ? csvScoreRows(paste, match.id, selected.rows.map(row => row.teamId))
        : lines.map(line => line.split("\t").map(cell => cell.trim()));
    } catch (error) { setPasteError(error instanceof Error ? error.message : "Could not read the CSV."); return; }
    if (parsed.length !== selected.rows.length) { setPasteError(`Paste one row for each of the ${selected.rows.length} teams.`); return; }
    const malformed = parsed.findIndex(row => row.length < 2 || row.length > 3);
    if (malformed >= 0) { setPasteError(`Row ${malformed + 1} needs Place, Eliminations and optional Points.`); return; }
    const rows = selected.rows.map((team, index) => {
      const placement = readNumber(parsed[index][0])!;
      const eliminations = readNumber(parsed[index][1])!;
      const changed = placement !== team.placement || eliminations !== team.eliminations;
      const points = stage?.scoring ? team.points : parsed[index].length === 3
        ? readNumber(parsed[index][2], true) : changed ? null : team.points;
      return { ...team, placement, eliminations,
        points };
    });
    for (const [index, row] of rows.entries()) {
      const error = validateRow(row, rows);
      if (error) { setPasteError(`Row ${index + 1}. ${error}`); return; }
    }
    setSelected({ ...selected, rows });
    setPaste("");
    setPasteError("");
    setScoreFile("");
    setTeamImportOpen(false);
    setTeamImportApplied(true);
  }
  return <>
    <StudioStageOverview picker={stage && <EsportsSelect menuAppearance="profile" label="Stage" value={stage.id}
      options={event.stages.map(item => ({ value: item.id, label: item.name }))} onValueChange={setStageId}/>} controls={<>
        <StudioEditorButton disabled={busy} onClick={() => setStageDialog({})}><PlusIcon size={16} aria-hidden="true"/>Add stage</StudioEditorButton>
        {stage && <StudioEditorButton disabled={busy} onClick={() => setStageDialog({ stage })}><PencilSimpleIcon size={16} aria-hidden="true"/>Edit stage</StudioEditorButton>}
        {event.stages.length > 1 && <StudioEditorButton disabled={busy} onClick={() => setShowProgression(true)}>
          <TreeStructureIcon size={16} aria-hidden="true"/>Road to Final
        </StudioEditorButton>}
        {stage && onImport && event.sources.length > 0 && <StudioEditorButton disabled={!canEnterScores} onClick={() => setShowImport(true)}>Import results</StudioEditorButton>}
    </>} stats={stage && <><strong>{event.format === "battle-royale" ? `${matches.length} scorecards` : `${stageSeries.length} series`}</strong>
        {[...mapCounts].map(([map, count]) => <span key={map}>{map}<b>{count}</b></span>)}
        {fixtures.some(row => pointsBoards.has(row.id)) && <span>{fixtures.filter(row => pointsBoards.has(row.id)).length} points tables</span>}
        {fixtures.some(row => !row.cancelled && !pointsBoards.has(row.id)) && <span>{fixtures.filter(row => !row.cancelled && !pointsBoards.has(row.id)).length} scheduled</span>}
    </>} action={stage && <StudioEditorButton emphasis="primary" disabled={busy || event.teams.length < 2} onClick={() => setNewMatch(true)}>
        <PlusIcon size={16} aria-hidden="true"/>{event.format === "battle-royale" ? "Add match" : "Add series"}
    </StudioEditorButton>} note={stage && event.teams.length < 2 && "Add at least two registered teams in Teams & rosters."}/>
    <StudioMatchGrid key={stage?.id} empty={event.format === "battle-royale" ? "No matches scheduled for this stage." : "No series scheduled for this stage."} entries={[
      ...matches.map((card, index): StudioMatchEntry => {
        const winner = card.results.find(row => row.placement === 1);
        const team = winner && teams.get(winner.teamId);
        const logo = team && event.media?.teamLogos?.[team.id];
        return { id: card.id, label: matchLabel(card), number: card.number ?? index + 1, title: card.map,
          state: "Result recorded", completed: true, result: true, date: card.startsAt ?? card.playedOn, winner: team && { name: team.name, logo }, points: winner?.points,
          facts: [{ label: "Teams", value: card.results.length }],
          scores: winner ? [{ label: "Elims", value: winner.eliminations }] : undefined,
          actions: <StudioEditorButton disabled={!canEnterScores} aria-label={`Edit ${matchLabel(card)}`}
            onClick={() => setSelected({ id: card.id, rows: card.results })}><PencilSimpleIcon size={16} aria-hidden="true"/>Edit scorecard</StudioEditorButton> };
      }),
      ...fixtures.map((fixture): StudioMatchEntry => {
        const board = pointsBoards.get(fixture.id);
        if (board) {
          const winner = board.rows.find(row => row.teamId === board.winnerTeamId);
          const team = winner && teams.get(winner.teamId);
          return { id:fixture.id, label:fixture.label, number:fixture.match!.number, title:fixture.match!.map, date:fixture.startsAt,
            state:"Points published", completed:true, result:true, points:winner?.points,
            winner:team && { name:team.name, logo:event.media?.teamLogos?.[team.id] }, facts:[{ label:"Teams", value:board.rows.length }],
            actions:<><StudioEditorButton onClick={() => setViewBoard(board)}>View points</StudioEditorButton>
              <StudioEditorButton disabled={!canEnterScores} onClick={() => setSelected({ id:fixture.id, rows:board.rows.map(row => ({
                teamId:row.teamId, placement:row.teamId === board.winnerTeamId ? 1 : NaN, eliminations:row.eliminations, points:row.points,
              })) })}>Enter finishing places</StudioEditorButton></> };
        }
        return { id: fixture.id, label: fixture.label, number: fixture.match!.number, title: fixture.match!.map,
        state: fixture.cancelled ? "Cancelled" : "Scheduled", result: false, date: fixture.startsAt, facts: [{ label: "Teams", value: fixture.match!.teamIds.length }],
        actions: <>{!fixture.cancelled && <StudioEditorButton emphasis="primary" disabled={!canEnterScores} onClick={() => setSelected({
          id: fixture.id, rows: fixture.match!.teamIds.map(teamId => ({ teamId, placement: NaN, eliminations: NaN, points: null })),
        })}>Enter scores</StudioEditorButton>}
          <StudioEditorButton disabled={busy} onClick={() => setSchedule(fixture)}>Edit schedule</StudioEditorButton>
          {fixture.cancelled ? <StudioEditorButton disabled={busy} onClick={() => change("fixtures", event.fixtures?.map(row =>
            row.id === fixture.id ? { ...row, cancelled: undefined } : row))}>Restore match</StudioEditorButton>
            : <StudioEditorButton emphasis="danger" disabled={busy} onClick={() => setCancelFixture(fixture)}>Cancel match</StudioEditorButton>}
        </>,
        };
      }),
      ...stageSeries.map((item): StudioMatchEntry => {
        const title = item.teamIds.map(id => id ? teams.get(id)?.name ?? "Team" : "Awaiting team").join(" vs ");
        return { id: item.id, label: title, title, state: item.status, result: item.status === "completed", completed: item.status === "completed",
          facts: [{ label: "Format", value: item.bestOf ? `Best of ${item.bestOf}` : "Pending" }],
          scores: item.score.some(value => value !== null) ? [{ label: "Series score", value: item.score.map(value => value ?? "—").join(" – ") }] : undefined,
          actions: <><StudioEditorButton disabled={busy} onClick={() => setSeries(item)}>Edit series</StudioEditorButton>
            <StudioEditorButton disabled={busy} onClick={() => setSchedule(item)}>
              {item.status === "completed" || item.status === "live" ? "Edit format" : "Edit schedule"}
            </StudioEditorButton></> };
      }),
    ]}/>
    {event.status === "upcoming" && fixtures.length > 0 && <StudioEditorNotice>Set the event to Ongoing in Event details to enter results.</StudioEditorNotice>}
    {showProgression && <StudioDialog title="Road to Final" wide container={container} onClose={() => setShowProgression(false)}>
      <StudioQualificationSetup event={event} change={change} onEdit={stage => {
        setShowProgression(false);
        setStageDialog({stage});
      }}/>
    </StudioDialog>}
    {stageDialog && <StudioCompetitionStage event={event} stage={stageDialog.stage} container={container} gamePresets={gamePresets}
      onClose={() => setStageDialog(null)} onApply={next => {
        change("stages", stageDialog.stage ? event.stages.map(item => item.id === next.id ? next : item) : [...event.stages, next]);
        setStageId(next.id); setStageDialog(null);
      }}/>}
    {showImport && onImport && <StudioResultsImport event={event} stageId={stage?.id} container={container} onClose={() => setShowImport(false)}
      onApply={next => { onImport(next); setShowImport(false); }}/>}
    {stage && newMatch && <StudioCompetitionMatch event={event} stage={stage} container={container} onClose={() => setNewMatch(false)} onApply={addMatch}/>}
    {stage && schedule && <StudioCompetitionMatch event={event} stage={stage} existing={schedule} container={container} onClose={() => setSchedule(null)} onApply={addMatch}/>}
    {viewBoard && <StudioDialog title={`${viewBoard.map} points table`} container={container} onClose={() => setViewBoard(null)}>
      <CompetitionTable caption="Published match points" columns={["Rank", "Team", "Placement points", "Eliminations", "Total"]}
        rows={viewBoard.rows.toSorted((a,b) => a.scoreboardRank-b.scoreboardRank).map(row => [row.scoreboardRank,
          <CompetitionTeamName key={row.teamId} event={event} id={row.teamId}/>, row.placementPoints, row.eliminations, row.points])}/>
    </StudioDialog>}
    {cancelFixture && <StudioDialog title="Cancel scheduled match?" compact destructive container={container} onClose={() => setCancelFixture(null)}
      applyLabel="Cancel match" onApply={() => {
        change("fixtures", event.fixtures?.map(row => row.id === cancelFixture.id ? { ...row, cancelled: true } : row));
        setCancelFixture(null);
      }}><p>{cancelFixture.label} will appear as cancelled on the schedule after publishing.</p></StudioDialog>}
    {series && <StudioSeriesResult event={event} series={series} container={container} onClose={() => setSeries(null)} onApply={next => {
      change("series", event.series.map(item => item.id === next.id ? next : item)); setSeries(null);
    }}/>}
    {match && selected && <StudioDialog title={<>{matchLabel(match)}
        <span className={styles.scorecardContext}>{[
          stage?.name, match.dayNumber && "Day " + match.dayNumber,
          scorecardDate && formatEsportsDate(scorecardDate),
        ].filter(Boolean).join(" · ")}</span>
      </>} wide={Boolean(playerStats)} container={container} onClose={close} closeLabel="Close scorecard"
      applyLabel="Apply scorecard to draft"
      disabled={busy || invalidRows || invalidPlayers || (playerEdits.size ? !playerStats?.ready : !draftScorecard && !correctedRows.length)}
      onApply={applyScorecard}
      toolbar={playerStats && <div className={styles.scorecardTabs} role="tablist" aria-label="Scorecard entry">
      {scorecardTabs.map(({ id, label, Icon }) => <button type="button" className={navigation.control} role="tab" key={id} id={tabsId + "-" + id}
        aria-controls={tabsId + "-panel-" + id} aria-selected={scorecardTab === id} tabIndex={scorecardTab === id ? 0 : -1}
        onClick={() => selectTab(id)} onKeyDown={event => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === "Home" ? "teams" : event.key === "End" ? "players" : id === "teams" ? "players" : "teams";
          selectTab(next);
          event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next === "teams" ? 0 : 1]?.focus();
        }}><Icon size={16} aria-hidden="true"/>{label}</button>)}
    </div>}>
    {applyError && <StudioEditorNotice error>{applyError}</StudioEditorNotice>}
    {invalidPlayers && <StudioEditorNotice error>Enter player stats as whole numbers of zero or more.</StudioEditorNotice>}
    {playerStats && scorecardTab === "players" && invalidRows &&
      <StudioEditorNotice>Complete the placements and eliminations under Team results before applying the scorecard.</StudioEditorNotice>}
    <div hidden={scorecardTab !== "teams"} className={styles.scorecardPane} role={playerStats ? "tabpanel" : undefined}
      id={tabsId + "-panel-teams"} aria-labelledby={playerStats ? tabsId + "-teams" : undefined}>
    <StudioEditorCard title="Team entry" actions={<StudioEditorButton disabled={busy} aria-expanded={teamImportOpen}
      onClick={() => { setTeamImportOpen(!teamImportOpen); setTeamImportApplied(false); }}>
      <UploadSimpleIcon size={16} aria-hidden="true"/>Import team scores
    </StudioEditorButton>}>
      <div className={styles.scorecardFilters}>
        <div className={styles.scorecardSearch}>
          <StudioEditorField label="Find a team">
            <input type="search" value={teamSearch} onChange={input => setTeamSearch(input.target.value)}/>
          </StudioEditorField>
          <MagnifyingGlassIcon size={16} aria-hidden="true"/>
        </div>
        <StudioEditorToggle label="Incomplete only" checked={incompleteOnly} onChange={setIncompleteOnly}/>
      </div>
      <p role="status">{teamRows.length - incomplete} of {teamRows.length} teams complete.{stage?.scoring && " Points use the stage’s scoring rules."}</p>
      {teamImportApplied && <p role="status">Team scores added to the scorecard.</p>}
    </StudioEditorCard>
    {teamImportOpen && <StudioEditorCard title="Import team scores" actions={<>
        <StudioEditorButton disabled={busy || teamCsvReading} onClick={() => downloadStudioFile(match.id + "-scores.csv",
          [scorecardCsvColumns, ...selected.rows.map(row => [match.id, row.teamId, numberText(row.placement), numberText(row.eliminations), numberText(row.points)])]
            .map(row => row.map(csvCell).join(",")).join("\r\n"), "text/csv")}>
          <DownloadSimpleIcon size={16} aria-hidden="true"/>Download team CSV
        </StudioEditorButton>
        <StudioFilePicker label="Upload team CSV" accept=".csv,text/csv" disabled={busy || teamCsvReading} onFile={async file => {
          const request = ++teamFileRequest.current;
          setPaste(""); setScoreFile(""); setPasteError("");
          if (file.size > 1024 * 1024) { setPasteError("Choose a CSV smaller than 1 MB."); return; }
          setTeamCsvReading(true);
          try {
            const text = await file.text();
            if (request !== teamFileRequest.current) return;
            setPaste(text);
            setScoreFile(file.name);
          } catch {
            if (request === teamFileRequest.current) setPasteError("Could not read the CSV.");
          } finally { if (request === teamFileRequest.current) setTeamCsvReading(false); }
        }}/>
      </>}>
        {scoreFile && <p role="status">{scoreFile} loaded.</p>}
      <StudioEditorField label="Paste team rows" hint="Keep the IDs in the CSV template. For spreadsheet rows without IDs, paste Place, Eliminations and optional Points in scorecard order.">
        <textarea value={paste} onChange={event => { setPaste(event.target.value); setPasteError(""); setScoreFile(""); }} rows={4} disabled={busy || teamCsvReading}/>
      </StudioEditorField>
      {pasteError && <p className={styles.rowError} role="alert">{pasteError}</p>}
      <div><StudioEditorButton disabled={busy || teamCsvReading || !paste.trim()} onClick={applyPaste}>Apply team rows</StudioEditorButton></div>
    </StudioEditorCard>}
    {!invalidRows && correctedRows.length > 0 && <StudioEditorDetails title={`Score changes · ${correctedRows.length}`}>
      <StudioEditorTable label="Scorecard changes"><table>
        <thead><tr><th scope="col">Team</th><th scope="col">Place</th><th scope="col">Eliminations</th>{!stage?.scoring && <th scope="col">Points</th>}</tr></thead>
        <tbody>{correctedRows.map(row => {
          const previous = previousScores.get(row.teamId)!;
          const show = (before: number | null, next: number | null) => before === next ? next ?? "—" : `${before ?? "—"} → ${next ?? "—"}`;
          return <tr key={row.teamId}>
            <th scope="row">{teams.get(row.teamId)?.name ?? row.teamId}</th>
            <td>{show(previous.placement,row.placement)}</td>
            <td>{show(previous.eliminations,row.eliminations)}</td>
            {!stage?.scoring && <td>{show(previous.points,row.points)}</td>}
          </tr>;
        })}</tbody>
      </table></StudioEditorTable>
    </StudioEditorDetails>}
    <StudioEditorCard title="Team scores">
    <StudioEditorTable className={`${styles.scoreSheet} ${styles.matchScoreSheet}`} label="Editable match scorecard, horizontally scrollable">
      <table>
        <thead><tr><th scope="col">Team</th><th scope="col">Place</th><th scope="col"><abbr title="Eliminations">Elims</abbr></th><th scope="col">Points</th></tr></thead>
        <tbody>{shownTeams.map(({ row, label, error }, index) => {
          const errorId = tabsId + "-score-error-" + index;
          const points = stage?.scoring ? (stage.scoring.placementPoints[row.placement - 1] ?? Number.NaN) +
            row.eliminations * stage.scoring.eliminationPoints + (row.bonusPoints ?? 0) : row.points;
          return <tr key={row.teamId} data-incomplete={Boolean(error) || undefined}>
            <th scope="row"><CompetitionTeamName event={event} id={row.teamId}/>
              {error && <small id={errorId} className={styles.rowError}>{error}</small>}</th>
            {(["placement", "eliminations", "points"] as const).map((field, i) => field === "points" && stage?.scoring
              ? <td key={field}><strong className={styles.scorecardPoints}>{Number.isFinite(points) ? points : "—"}</strong></td> :
              <td key={field}><input aria-label={`${label} ${["place", "eliminations", "points"][i]}`} inputMode="numeric" disabled={busy || (field === "points" && !!stage?.scoring)}
                aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} value={numberText(row[field])}
                onChange={input => {
                  const next = { ...row, [field]: readNumber(input.target.value, field === "points") };
                  if (!stage?.scoring && field !== "points" && next[field] !== row[field]) {
                    next.points = next.placement === previousScores.get(row.teamId)?.placement &&
                      next.eliminations === previousScores.get(row.teamId)?.eliminations ? previousScores.get(row.teamId)!.points : null;
                  }
                  setSelected({ ...selected, rows: selected.rows.map(item => item.teamId === row.teamId ? next : item) });
                }}/></td>)}
          </tr>;
        })}{!shownTeams.length && <tr><td colSpan={4}>{incompleteOnly && !incomplete ? "All team results are complete." : "No teams match these filters."}</td></tr>}</tbody>
      </table>
    </StudioEditorTable>
    </StudioEditorCard>
    </div>
    {playerStats && <div hidden={scorecardTab !== "players"} role="tabpanel" id={tabsId + "-panel-players"} aria-labelledby={tabsId + "-players"}>
      {playerTabOpened && (playerStats.ready
        ? <StudioPlayerScorecard matchId={match.id} teams={selected.rows.flatMap(row => teams.get(row.teamId) ?? [])}
            rows={scorecardPlayerRows(event, match)} edits={playerEdits} onEdit={editPlayer} onImport={importPlayers} disabled={busy}/>
        : playerStats.feedback)}
    </div>}
    </StudioDialog>}
  </>;
}

export function PilotStandings({ event, change, container, locked, onEditMatches }: {
  event: Competition; change: Fields; container: HTMLElement | null; locked: boolean; onEditMatches: () => void;
}) {
  const [selected, setSelected] = useState("");
  const [table, setTable] = useState("0");
  const [editColors,setEditColors] = useState(false);
  const stageId = event.stages.some(stage => stage.id === selected)
    ? selected
    : event.standings.at(-1)?.stageId ?? event.stages.at(-1)?.id;
  const boards = useMemo(() => {
    if (!stageId) return [];
    const current = competitionStageBoards(event, stageId);
    if (current.some(board => board.computed)) {
      const saved = event.standings.findLast(board => board.stageId === stageId && !board.computed);
      return saved ? [...current,saved] : current;
    }
    return current.some(board => !board.scorecardsOnly) ? [...current, ...scorecardStandings(event, stageId)] : current;
  }, [event, stageId]);
  const board = boards[Number(table)] ?? boards[0];
  const stage = event.stages.find(item => item.id === stageId);
  return <>
    <CompetitionStandings event={event} board={board} stageId={stageId} compact headerActions={
      <div className={styles.standingsControls}>
        {event.stages.length > 0 && <EsportsSelect label="Stage" value={stageId ?? ""} onValueChange={id => { setSelected(id); setTable("0"); }}
          options={event.stages.map(stage => ({ value: stage.id, label: stage.name }))}/>}
        {boards.length > 1 && <EsportsSelect label="Standings table" value={String(boards.indexOf(board))} onValueChange={setTable}
          options={boards.map((item, index) => ({ value: String(index), label: item.lobby ?? (item.scorecardsOnly ? "Scorecard totals" : item.computed ? "Calculated standings" : "Saved standings") }))}/>}
        {board?.throughMatch != null && <span>{board.scorecardsOnly ? `Scorecard totals · ${board.throughMatch} recorded matches` : "Through match " + board.throughMatch}</span>}
        {stage && event.format === "battle-royale" && <StudioEditorButton disabled={locked} onClick={() => setEditColors(true)}>
          <SlidersHorizontalIcon size={16} aria-hidden="true"/>Table outcomes
        </StudioEditorButton>}
        <StudioEditorButton onClick={onEditMatches}>Open Matches</StudioEditorButton>
      </div>
    }/>
    {stage && editColors && !locked && <StudioStageStandingsSettings stage={stage} stages={event.stages} container={container}
      onClose={() => setEditColors(false)} onApply={next => {
        change("stages",event.stages.map(item => item.id === next.id ? next : item));
        setEditColors(false);
      }}/>}
  </>;
}
