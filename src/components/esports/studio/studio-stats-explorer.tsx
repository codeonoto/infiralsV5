"use client";

import { useState, type ReactNode } from "react";
import { ArrowRightIcon, CaretLeftIcon, CaretRightIcon, DownloadSimpleIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { csvCell } from "@/lib/esports/studio-match-csv";
import { sortStatRows, statMetricOptions } from "@/lib/esports/competition-stat-filters";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { EsportsSelect } from "../esports-select";
import { EventLogo } from "../event-logo";
import { downloadStudioFile } from "./studio-match-editor";
import { StudioEditorButton, StudioEditorCard, StudioEditorField, StudioEditorFields, StudioEditorTable } from "./studio-editor-ui";
import styles from "./studio-competition-editor.module.css";

type Option = { value: string; label: string };
export type StudioStatRow = {
  id: string; name: string; playerId?: string; team?: string; teamId?: string; stageId?: string; scope?: string;
  matchId?: string | null; map?: string; date?: string;
  metrics: Record<string, number | null | undefined>;
};
const pageSize = 25;
const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function StudioStatsExplorer({ name, players, teams, teamOptions, stages, onEditMatches, scopeActions, scopeNote, splitPlayerStats, standardPlayerColumns, teamLogos, initialStage = "" }: {
  name: string; players: StudioStatRow[]; teams: StudioStatRow[];
  teamOptions: Option[]; stages: Option[]; onEditMatches: () => void;
  scopeActions?:ReactNode; scopeNote?: string;
  splitPlayerStats?: boolean; standardPlayerColumns?: boolean; teamLogos?: Record<string, string>; initialStage?: string;
}) {
  const [view, setView] = useState<"players" | "teams">("players");
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState("");
  const [stage, setStage] = useState(initialStage);
  const [match, setMatch] = useState("");
  const [day, setDay] = useState("");
  const [map, setMap] = useState("");
  const [metric, setMetric] = useState("");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [playerScope, setPlayerScope] = useState<"stage" | "match" | null>(null);
  const [page, setPage] = useState(0);
  const isPlayers = view === "players";
  const selected = isPlayers ? players : teams;
  const stageNames = new Map(stages.map(option => [option.value, option.label]));
  const eligible = selected.filter(row => (!team || row.teamId === team) && (!stage || row.stageId === stage));
  const usePlayerScope = isPlayers && splitPlayerStats;
  const hasStageTotals = usePlayerScope && eligible.some(row => !row.matchId);
  const hasMatchStats = usePlayerScope && eligible.some(row => !!row.matchId);
  const activeScope = isPlayers && standardPlayerColumns ? playerScope ?? "stage"
    : hasStageTotals && hasMatchStats ? playerScope ?? "stage" : hasStageTotals ? "stage" : "match";
  const inScope = (row: StudioStatRow) => !usePlayerScope || !!row.matchId === (activeScope === "match");
  const matchRows = activeScope === "match" && usePlayerScope ? eligible.filter(row => row.matchId) : [];
  const dayOptions = [...new Set(matchRows.flatMap(row => row.date ?? []))].sort();
  const mapOptions = [...new Set(matchRows.flatMap(row => row.map ?? []))].sort();
  const scopedMatches = matchRows.filter(row => (!day || row.date === day) && (!map || row.map === map));
  const matchOptions = [...new Map(scopedMatches.flatMap(row => row.matchId ? [[row.matchId,
      [!stage && row.stageId ? stageNames.get(row.stageId) : undefined, row.scope ?? row.matchId].filter(Boolean).join(" · ")] as const] : []))]
    .map(([value, label]) => ({ value, label }));
  const selectedMatch = matchOptions.some(option => option.value === match) ? match : "";
  const scopedRows = (activeScope === "match" && usePlayerScope ? scopedMatches : eligible.filter(inScope))
    .filter(row => !selectedMatch || row.matchId === selectedMatch);
  const search = query.trim().toLowerCase();
  const metricOptions = statMetricOptions(scopedRows);
  const selectedMetric = metricOptions.includes(metric) ? metric : "";
  const rows = sortStatRows(scopedRows.filter(row => [row.name, row.team, row.scope].some(value => value?.toLowerCase().includes(search))), selectedMetric, order);
  const columnRows = selected.filter(inScope);
  const columns = [...new Set(columnRows.flatMap(row => Object.keys(row.metrics)))];
  const hasScope = columnRows.some(row => row.scope) && !(usePlayerScope && activeScope === "stage");
  const showStage = stages.length > 0 && !stage;
  const showScope = hasScope && !selectedMatch;
  const displayMetrics = isPlayers && standardPlayerColumns ? columns : columns.filter(key => metricOptions.includes(key));
  const emphasis = selectedMetric || (displayMetrics.includes("Total points") ? "Total points" : displayMetrics.includes("Eliminations") ? "Eliminations" : undefined);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);
  const headings = [isPlayers ? "Player" : "Team", ...(isPlayers ? ["Team"] : []), ...(stages.length ? ["Stage"] : []), ...(hasScope ? ["Scope"] : []), ...columns];
  const describe = (row: StudioStatRow) => [row.name, ...(isPlayers ? [row.team] : []), ...(stages.length ? [stageNames.get(row.stageId ?? "")] : []), ...(hasScope ? [row.scope] : [])];
  const cells = (row: StudioStatRow) => [...describe(row), ...columns.map(key => row.metrics[key])];
  const tableLabel = isPlayers ? "Player statistics" : "Team statistics";
  const first = current * pageSize;
  const last = Math.min(first + pageSize, rows.length);

  return <StudioEditorCard title={tableLabel} actions={<>{scopeActions}
    <StudioEditorButton onClick={onEditMatches}>Open Matches<ArrowRightIcon size={16} aria-hidden="true"/></StudioEditorButton>
    <StudioEditorButton disabled={!rows.length}
      onClick={() => downloadStudioFile(name + "-" + view + "-statistics.csv", [headings, ...rows.map(cells)].map(row => row.map(csvCell).join(",")).join("\r\n"))}>
      <DownloadSimpleIcon size={16} aria-hidden="true"/>Export CSV
    </StudioEditorButton></>}>
    {scopeNote && <p>{scopeNote}</p>}
    <div className={styles.statsModes}>
      <div className={styles.statsActions} role="group" aria-label="Statistics view">
        <StudioEditorButton aria-pressed={isPlayers} onClick={() => { setView("players"); setPage(0); }}>Players</StudioEditorButton>
        <StudioEditorButton aria-pressed={!isPlayers} onClick={() => { setView("teams"); setPage(0); }}>Teams</StudioEditorButton>
      </div>
      {(isPlayers && standardPlayerColumns || hasStageTotals && hasMatchStats) && <div className={styles.statsActions} role="group" aria-label="Player statistics scope">
        <StudioEditorButton aria-pressed={activeScope === "stage"} onClick={() => { setPlayerScope("stage"); setPage(0); }}>Stage totals</StudioEditorButton>
        <StudioEditorButton aria-pressed={activeScope === "match"} onClick={() => { setPlayerScope("match"); setPage(0); }}>Match stats</StudioEditorButton>
      </div>}
    </div>
    <div className={styles.statFilters}>
      <StudioEditorFields><StudioEditorField label="Search statistics" wide><input type="search" placeholder={isPlayers ? "Player or team" : "Team name"} value={query} onChange={input => { setQuery(input.target.value); setPage(0); }}/></StudioEditorField></StudioEditorFields>
      {stages.length > 0 && <EsportsSelect label="Stage" value={stage} onValueChange={value => { setStage(value); setMatch(""); setDay(""); setMap(""); setPage(0); }} options={[{value:"",label:"All stages"}, ...stages]}/>}
      {teamOptions.length > 0 && <EsportsSelect label="Team" value={team} onValueChange={value => { setTeam(value); setMatch(""); setDay(""); setMap(""); setPage(0); }} options={[{value:"",label:"All teams"}, ...teamOptions]}/>}
      {dayOptions.length > 1 && <EsportsSelect label="Match day" value={day} onValueChange={value => { setDay(value); setMatch(""); setPage(0); }}
        options={[{value:"",label:"All days"}, ...dayOptions.map(value => ({ value, label: formatEsportsDate(value) }))]}/>}
      {mapOptions.length > 1 && <EsportsSelect label="Map" value={map} onValueChange={value => { setMap(value); setMatch(""); setPage(0); }}
        options={[{value:"",label:"All maps"}, ...mapOptions.map(value => ({ value, label: value }))]}/>}
      {matchOptions.length > 0 && <EsportsSelect label="Match" value={selectedMatch} onValueChange={value => { setMatch(value); setPage(0); }} options={[{value:"",label:"All matches"}, ...matchOptions]}/>}
      {metricOptions.length > 0 && <EsportsSelect label="Sort by" value={selectedMetric} onValueChange={value => { setMetric(value); setPage(0); }}
        options={[{value:"",label:"Recorded order"}, ...metricOptions.map(value => ({ value, label: value }))]}/>}
      {selectedMetric && <EsportsSelect label="Sort direction" value={order} onValueChange={value => { setOrder(value === "asc" ? "asc" : "desc"); setPage(0); }}
        options={[{value:"desc",label:"Highest first"},{value:"asc",label:"Lowest first"}]}/>}
    </div>
    <div className={styles.statResults}>
      <p className={styles.statCount} aria-live="polite">
        {pages > 1
          ? `${number.format(first + 1)}–${number.format(last)} of ${number.format(rows.length)} records`
          : `${number.format(rows.length)} ${rows.length === 1 ? "record" : "records"}`}
      </p>
      {(query || team || stage || match || day || map || metric) && <StudioEditorButton onClick={() => {
        setQuery(""); setTeam(""); setStage(""); setMatch(""); setDay(""); setMap(""); setMetric(""); setOrder("desc"); setPage(0);
      }}>Clear filters</StudioEditorButton>}
      {pages > 1 && <nav className={styles.statsActions} aria-label="Statistics pages">
        <StudioEditorButton iconOnly aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)}><CaretLeftIcon size={16} aria-hidden="true"/></StudioEditorButton>
        <span>{current + 1} / {pages}</span>
        <StudioEditorButton iconOnly aria-label="Next page" disabled={current + 1 === pages} onClick={() => setPage(current + 1)}><CaretRightIcon size={16} aria-hidden="true"/></StudioEditorButton>
      </nav>}
    </div>
    {rows.length ? <StudioEditorTable label={`${tableLabel} results`} className={styles.statTable}>
      <table><thead><tr>
        <th scope="col">{isPlayers ? "Player" : "Team"}</th>
        {showStage && <th scope="col">Stage</th>}
        {showScope && <th scope="col">{isPlayers ? "Match" : "Source"}</th>}
        {displayMetrics.map(key => <th key={key} scope="col" data-metric data-emphasis-cell={key === emphasis || undefined}
          title={key === "Recorded matches" ? key : undefined}>{key === "Recorded matches" ? "Matches" : key}</th>)}
      </tr></thead>
        <tbody>{rows.slice(first, last).map((row,i) => <tr key={row.id + ":" + (row.stageId ?? "") + ":" + i}>
          <th scope="row"><span className={styles.statIdentity}>
            <StatTeamLogo src={row.teamId ? teamLogos?.[row.teamId] : undefined}/>
            <span><strong>{row.name}</strong>{isPlayers && row.team && <small>{row.team}</small>}</span>
          </span></th>
          {showStage && <td>{stageNames.get(row.stageId ?? "") ?? "—"}</td>}
          {showScope && <td>{row.scope ?? "—"}</td>}
          {displayMetrics.map(key => <td key={key} data-metric data-emphasis-cell={key === emphasis || undefined}>
            {row.metrics[key] != null ? number.format(row.metrics[key]) : "—"}
          </td>)}
        </tr>)}</tbody>
      </table>
    </StudioEditorTable> : <p className={styles.statEmpty}>{isPlayers && standardPlayerColumns && activeScope === "match" && !hasMatchStats
      ? "No match-level player stats recorded for this selection." : selected.length ? "No results match these filters." : "No statistics recorded for this view."}</p>}
  </StudioEditorCard>;
}

function StatTeamLogo({ src }: { src?: string }) {
  return <span className={styles.statLogo}>{src ? <EventLogo src={src} width={24} height={24}/> : <UsersThreeIcon size={16} aria-hidden="true"/>}</span>;
}
