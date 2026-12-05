import assert from "node:assert/strict";
import test from "node:test";
import { competitionReplayBoards, competitionReplayBroadcasts, competitionReplayMatches } from "../src/lib/esports/competition-replay.ts";

const base = { format: "battle-royale", stages: [{ id: "final" }], teams: [], series: [], standings: [], brMatches: [] };
const replay = "https://www.youtube.com/watch?v=ysz5S6PUM-U";

test("past matches keep scorecards first for duplicate IDs and sort each recorded day newest first", () => {
  const scored = (id, number, playedOn) => ({ id, number, playedOn, stageId: "final", map: "Erangel", results: [] });
  const fixture = (id, startsAt, extra = {}) => ({ id, label: id, stageId: "final", startsAt, ...extra });
  const event = { ...base,
    brMatches: [scored("one", 1, "2026-11-01"), scored("nine", 9, "2026-11-02"), scored("twelve", 12, "2026-11-02")],
    fixtures: [fixture("nine", "2026-11-02T12:00:00Z"), fixture("pending", "2026-11-01T12:00:00Z"),
      fixture("cancelled", "2026-11-03T12:00:00Z", { cancelled: true })],
  };
  const matches = competitionReplayMatches(event);
  assert.deepEqual(matches.map(match => match.id), ["twelve", "nine", "pending", "one"]);
  assert.equal(matches[2].detail, "Result pending");
  assert.equal(matches[2].playedOn, "2026-11-01");
});

test("saved live videos are reusable as replays while reused links remain available for each day", () => {
  const live = { id: "saved", stageId: "final", kind: "live", url: replay, airedOn: "2026-11-01" };
  const fixture = (id, startsAt) => ({ id, stageId: "final", startsAt, label: id, broadcastUrl: replay });
  const event = { ...base,
    broadcasts: [{ id: "channel", kind: "channel", url: "https://kick.com/example" }, live],
    fixtures: [fixture("same-day", "2026-11-01T12:00:00Z"), fixture("next-day", "2026-11-02T12:00:00Z")],
  };
  assert.deepEqual(competitionReplayBroadcasts(event).map(({ id, airedOn, kind }) => [id, airedOn, kind]), [
    ["fixture:next-day", "2026-11-02", "recording"], ["saved", "2026-11-01", "recording"],
  ]);
  assert.equal(live.kind, "live");
});

test("ongoing match pages preserve upcoming fixtures and keep the pinned current match separate", () => {
  const fixtures = ["elapsed", "active", "upcoming"].map((id, index) => ({
    id, label:id, stageId:"final", startsAt:`2026-11-0${index + 1}T12:00:00Z`,
  }));
  const matches = competitionReplayMatches({ ...base, fixtures }, Date.parse("2026-11-02T12:00:00Z"), "active");
  assert.deepEqual(matches.map(({ id, detail }) => [id, detail]), [
    ["elapsed", "Result pending"], ["upcoming", "Scheduled"],
  ]);
});

test("archived points tables retain the latest published total separately for each lobby", () => {
  const rows = [{ teamId: "one", rank: 1, points: 21 }];
  const event = { ...base, standings: [
    { stageId: "final", lobby: "A", rows, throughMatch: 4 },
    { stageId: "final", lobby: "B", rows, throughMatch: 6 },
    { stageId: "final", lobby: "A", rows, throughMatch: 8 },
    { stageId: "final", lobby: "A", rows, recordedOn: "2026-11-01", throughMatch: 2 },
  ] };
  assert.deepEqual(competitionReplayBoards(event, "final").map(board => [board.lobby, board.throughMatch]), [["A", 8], ["B", 6]]);
});
