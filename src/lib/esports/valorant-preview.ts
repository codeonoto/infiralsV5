import type { ValorantCheckpoint } from "./types";

// Historical checkpoint: 17 October 2026, Lotus halftime. Never a live provider response.
// VLR map record: Split 5–13, Summit 13–10, Lotus first half 7–5 (VIT first).
// Later scores are deliberately excluded from this mid-series payload.
export const valorantPreview: ValorantCheckpoint = {
  event: "Champions Shanghai 2026",
  date: "2026-10-17",
  venue: "Mercedes-Benz Arena · Shanghai",
  timeIST: "12:30",
  sides: ["Team Vitality", "100 Thieves"],
  score: [1, 1],
  bestOf: 5,
  stage: "Lower Bracket Final",
  phase: "Halftime",
  finalOpponent: "LOUD",
  round: 13,
  maps: [
    { name: "Split", score: [5, 13], status: "Completed" },
    { name: "Summit", score: [13, 10], status: "Completed" },
    { name: "Lotus", score: [7, 5], status: "Live" },
    { name: "Ascent", status: "Upcoming" },
    { name: "Haven", status: "Upcoming" },
  ],
  teams: [
    { name: "Team Vitality", code: "VIT", players: ["Derke", "Sayonara", "PROFEK", "Chronicle", "Jamppi"] },
    { name: "100 Thieves", code: "100T", players: ["Timotino", "Cryocells", "vora", "bang", "Asuna"] },
  ],
  veto: [
    { team: "VIT", action: "Ban", map: "Sunset" },
    { team: "100T", action: "Ban", map: "Abyss" },
    { team: "VIT", action: "Pick", map: "Split" },
    { team: "100T", action: "Pick", map: "Summit" },
    { team: "VIT", action: "Pick", map: "Lotus" },
    { team: "100T", action: "Pick", map: "Ascent" },
    { team: "—", action: "Decider", map: "Haven" },
  ],
  priorMatches: [
    { stage: "Upper Final", date: "2026-10-16", sides: ["Team Vitality", "LOUD"], score: [1, 2] },
    { stage: "Lower Round 3", date: "2026-10-16", sides: ["100 Thieves", "G2 Esports"], score: [2, 1] },
  ],
  sources: [
    { label: "Riot Games · event format and schedule", url: "https://valorantesports.com/en-US/news/champions-shanghai-everything-you-need-to-know" },
    { label: "VLR · match, map halves, rosters and veto", url: "https://www.vlr.gg/754743/team-vitality-vs-100-thieves-valorant-champions-2026-lbf" },
    { label: "THESPIKE · match format and map veto", url: "https://www.thespike.gg/match/team-vitality-100-thieves/148330" },
    { label: "Riot Games · finals venue", url: "https://valorantesports.com/en-US/news/champions-shanghai-grand-finals-weekend-preview" },
  ],
};
