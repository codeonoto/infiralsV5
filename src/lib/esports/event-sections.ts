/** Shared public section order for every game and both event editors. */
export const eventSections = [
  ["overview", "Overview"],
  ["awards", "MVPs & awards"],
  ["matches", "Matches & streams"],
  ["format", "Format & groups"],
  ["teams", "Teams & rosters"],
  ["prizes", "Prize pool"],
  ["statistics", "Statistics"],
  ["progression", "Road to final"],
  ["news", "News"],
] as const;

export type EventSection = typeof eventSections[number][0];

export function eventSection(value?: string): EventSection {
  // Keep links to the earlier automation page usable.
  if (value === "schedule" || value === "results") return "matches";
  return eventSections.find(([id]) => id === value)?.[0] ?? "overview";
}

export function visibleEventSections(mode: "upcoming" | "ongoing" | "completed") {
  return mode === "upcoming" ? eventSections.filter(([id]) => ["overview", "teams", "news"].includes(id)) : eventSections;
}
