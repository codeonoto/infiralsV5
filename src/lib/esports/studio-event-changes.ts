import type { Competition } from "./competition";

export const studioChangeFields = {
  event: ["name", "status", "startsOn", "endsOn", "year", "format", "organizer", "venue", "overview", "region", "tier", "season", "showTeamFlags", "championRush", "prizePool", "prizeBreakdown", "sources", "evidence", "media", "coverage", "missing", "legacyId", "supersededBy"],
  matches: ["stages", "progressionFinalStageId", "fixtures", "brMatches", "series", "matchStandings", "importReceipts", "recordedScorecardCount"],
  points: ["standings"],
  teams: ["teams"],
  broadcasts: ["broadcasts"],
  live: ["liveFeed", "lifecycle", "liveUntil"],
  awards: ["awards", "podium"],
  statistics: ["statistics", "teamStatistics", "metricOrder"],
  coverage: ["articleLinks"],
} satisfies Record<string, (keyof Competition)[]>;

export type StudioChangeSection = keyof typeof studioChangeFields;
export type StudioChange = { id: number; section: StudioChangeSection; subject: string; field: string; before: unknown; after: unknown };
type RecordValue = Record<string, unknown>;
const objectValue = (value: unknown): value is RecordValue => Boolean(value && typeof value === "object" && !Array.isArray(value));
const labels: Record<string, string> = { brMatches: "Match scorecards", prizeBreakdown: "Prize breakdown", prizePool: "Prize pool",
  inrReference: "INR reference", liveFeed: "Live feed", liveUntil: "Live until", sourceUrl: "Source URL", url: "URL", sources: "Registered sources",
  articleLinks: "Linked articles", checkedAt: "Checked at", results: "Team results", rows: "Table rows", podium: "Podium", series: "Series",
  importReceipts: "Import receipts", statistics: "Player statistics", teamStatistics: "Team statistics", score: "Series score",
  photoSrc: "Photo", bannerSrc: "Banner", logoSrc: "Logo", recordedScorecardCount: "Recorded scorecards", isIgl: "IGL",
  showTeamFlags: "Show team country flags", countryCode: "Team country", standingsDisplay: "Points Table outcomes",
  progressionFinalStageId: "Road to Final destination",
};

export function studioFieldLabel(key: string) {
  const name = key.replace(/([a-z])([A-Z])/g, "$1 $2");
  return labels[key] ?? name.charAt(0).toUpperCase() + name.slice(1);
}

function rowIdentity(row: RecordValue, field: string): string | null {
  if (field === "evidence") return JSON.stringify([row.field, row.sourceUrl]);
  if (field === "awards") return JSON.stringify([row.title, row.recipientTeamId ?? row.recipientPlayerId ?? row.recipient]);
  if (field === "importReceipts") return JSON.stringify([row.sourceUrl, row.reference]);
  if (field === "standings") return JSON.stringify([row.stageId, row.lobby, row.throughMatch, row.recordedOn, row.computed, row.scorecardsOnly]);
  const key = row.id ?? row.articleId ?? (field === "sources" ? row.url : undefined) ?? row.teamId ?? row.place ?? row.name;
  return typeof key === "string" || typeof key === "number" ? String(key) : null;
}

function indexRows(rows: unknown[], field: string) {
  const index = new Map<string, RecordValue>();
  for (const row of rows) {
    if (!objectValue(row)) return null;
    const key = rowIdentity(row, field);
    if (key === null || index.has(key)) return null;
    index.set(key, row);
  }
  return index;
}

export function compareStudioDocuments(before: Competition | null, after: Competition) {
  const changes: StudioChange[] = [];
  const teams = new Map([...(before?.teams ?? []), ...after.teams].map(team => [team.id, team.name]));
  const stages = new Map([...(before?.stages ?? []), ...after.stages].map(stage => [stage.id, stage.name]));
  const players = new Map([...(before?.teams ?? []), ...after.teams].flatMap(team => team.roster.map(player => [player.id, player.name] as const)));

  function rowLabel(row: RecordValue, field: string, key: string) {
    const team = typeof row.teamId === "string" ? teams.get(row.teamId) : undefined;
    const player = typeof row.playerId === "string" ? players.get(row.playerId) : undefined;
    const stage = typeof row.stageId === "string" ? stages.get(row.stageId) : undefined;
    if (field === "brMatches") return [stage, row.number ? "Match " + row.number : "Match scorecard", row.map].filter(Boolean).join(" · ");
    if (field === "series") return Array.isArray(row.teamIds) ? row.teamIds.map(id => teams.get(String(id)) ?? "Awaiting team").join(" vs ") : "Series";
    if (field === "standings") return [stage, row.lobby, row.throughMatch == null ? "Standings" : "Through match " + row.throughMatch].filter(Boolean).join(" · ");
    return String(row.name ?? row.title ?? row.label ?? row.reference ?? row.field ??
      (row.place !== undefined ? "Place " + row.place : undefined) ?? player ?? team ?? key);
  }

  function add(section: StudioChangeSection, subject: string, field: string, left: unknown, right: unknown) {
    changes.push({ id: changes.length, section, subject, field, before: left, after: right });
  }

  function visit(section: StudioChangeSection, subject: string, field: string, left: unknown, right: unknown) {
    if (Object.is(left, right)) return;
    if ((Array.isArray(left) || left === undefined) && (Array.isArray(right) || right === undefined)) {
      const previous = indexRows(left ?? [], field), next = indexRows(right ?? [], field);
      if (previous && next) {
        const previousOrder = [...previous.keys()].filter(key => next.has(key)), nextOrder = [...next.keys()].filter(key => previous.has(key));
        if (previousOrder.some((key, index) => key !== nextOrder[index]))
          add(section, subject, studioFieldLabel(field) + " order", previousOrder.map(key => rowLabel(previous.get(key)!, field, key)),
            nextOrder.map(key => rowLabel(next.get(key)!, field, key)));
        for (const key of new Set([...previous.keys(), ...next.keys()])) {
          const a = previous.get(key), b = next.get(key);
          const name = rowLabel((b ?? a)!, field, key);
          if (!a || !b) add(section, subject, name, a, b);
          else visit(section, subject ? subject + " / " + name : name, field, a, b);
        }
        return;
      }
      if (Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((item, index) => Object.is(item, right[index]))) return;
    }
    if ((objectValue(left) || left === undefined) && (objectValue(right) || right === undefined)) {
      const a = left ?? {}, b = right ?? {};
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        visit(section, subject ? subject + " / " + studioFieldLabel(field) : studioFieldLabel(field), key, a[key], b[key]);
      }
      return;
    }
    add(section, subject, studioFieldLabel(field), left, right);
  }

  for (const [section, fields] of Object.entries(studioChangeFields)) {
    for (const field of fields) visit(section as StudioChangeSection, "", field, before?.[field], after[field]);
  }
  return changes;
}
