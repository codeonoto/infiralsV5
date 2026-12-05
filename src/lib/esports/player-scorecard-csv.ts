import type { CompetitionTeam } from "./competition";
import { scorecardPlayerKey, scorecardPlayerMetrics, scorecardPlayerValue,
  type ScorecardPlayerEdits, type ScorecardPlayerMetric } from "./competition-player-scorecard";
import { csvCell, parseCsvRows } from "./scorecard-csv";

const columns = ["matchId", "teamId", "playerId", "team", "player", ...scorecardPlayerMetrics];
const csvLimit = 1024 * 1024;

function eligiblePlayers(teams: CompetitionTeam[]) {
  return teams.flatMap(team => team.roster.filter(player => !player.isStaff).map(player => ({
    teamId: team.id, playerId: player.id, teamName: team.name, playerName: player.name,
  })));
}

export function playerScorecardTemplate(matchId: string, teams: CompetitionTeam[]) {
  const safeCell = (value: string) => /^[\s]*[=+\-@]|^[\t\r\n]/.test(value) ? "'" + value : value;
  const rosterRows = eligiblePlayers(teams).map(({ teamId, playerId, teamName, playerName }) =>
    [matchId, teamId, playerId, safeCell(teamName), safeCell(playerName), ...scorecardPlayerMetrics.map(() => "")]);
  return [columns, ...rosterRows].map(row => row.map(csvCell).join(",")).join("\r\n");
}

export function readPlayerScorecardCsv(text: string, matchId: string, teams: CompetitionTeam[]) {
  if (text.length > csvLimit) throw Error("Use a player stats file smaller than 1 MB.");
  const input = text.replace(/^\uFEFF/, "");
  const firstLine = input.split(/\r?\n/, 1)[0];
  const rows = parseCsvRows(input, firstLine.includes("\t") ? "\t" : ",");
  const header = rows.shift();
  if (JSON.stringify(header?.map(cell => cell.trim())) !== JSON.stringify(columns)) {
    throw Error("Keep the player stats template headers and their order.");
  }
  const roster = new Map(eligiblePlayers(teams).map(player => [scorecardPlayerKey(player.teamId, player.playerId), player]));
  const edits: ScorecardPlayerEdits = new Map();
  const seen = new Set<string>();
  for (const [index, row] of rows.entries()) {
    const [id, teamId, playerId] = row;
    const key = scorecardPlayerKey(teamId, playerId);
    const player = roster.get(key);
    const line = "Row " + (index + 2) + ". ";
    if (row.length !== columns.length) throw Error(line + "Keep all template columns.");
    if (id !== matchId) throw Error(line + "Use a template downloaded from this match.");
    if (!player) throw Error(line + "Select a rostered player from a team in this match.");
    if (seen.has(key)) throw Error(line + "Include each team and player pair once.");
    seen.add(key);
    const metrics: Partial<Record<ScorecardPlayerMetric, string>> = {};
    for (const [column, field] of scorecardPlayerMetrics.entries()) {
      const value = scorecardPlayerValue(row[column + 5]);
      if (Number.isNaN(value)) throw Error(line + "Use whole numbers of zero or more for player stats.");
      if (value !== null) metrics[field] = String(value);
    }
    if (Object.keys(metrics).length) edits.set(key, { teamId, playerId, metrics });
  }
  if (!edits.size) throw Error("Enter at least one player stat in the template.");
  return edits;
}
