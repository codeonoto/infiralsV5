export const scorecardCsvColumns = ["matchId", "teamId", "place", "eliminations", "points"];
export const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export function parseCsvRows(text: string, delimiter = ",") {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index++;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index++;
      row.push(cell);
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (quoted) throw new Error("Close every quoted CSV cell.");
  row.push(cell);
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export function csvScoreRows(text: string, matchId: string, teamIds: string[]) {
  const cells = parseCsvRows(text.replace(/^\uFEFF/, ""));
  const header = cells.shift();
  if (JSON.stringify(header) !== JSON.stringify(scorecardCsvColumns)) throw new Error("Keep the exported scorecard CSV columns unchanged.");
  if (cells.length !== teamIds.length) throw new Error("Include one CSV row for each team.");
  const assigned = new Map<string, string[]>();
  for (const [id, team, ...values] of cells) {
    if (id !== matchId || !teamIds.includes(team) || assigned.has(team) || values.length !== 3)
      throw new Error("Use the exported match ID and each team ID once.");
    assigned.set(team, values);
  }
  return teamIds.map(id => assigned.get(id)!);
}
