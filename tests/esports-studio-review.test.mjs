import test from "node:test";
import assert from "node:assert/strict";
import { emptyCompetition } from "../src/lib/esports/automation-model.mjs";
import { validateCompetition } from "../src/lib/esports/competition-validation.mjs";
import { competitionSourceOptions, countCompetitionSourceReferences, editCompetitionSource, removeCompetitionSource } from "../src/lib/esports/competition-source-management.ts";
import { prepareCompetitionResultsImport } from "../src/lib/esports/competition-results-import.ts";
import { compareStudioDocuments } from "../src/lib/esports/studio-event-changes.ts";

const source = "https://kraftonindiaesports.com/archive";
const replacement = "https://kraftonindiaesports.com/results";
const checkedAt = "2026-12-03T05:00:00.000Z";
function event() {
  const draft = emptyCompetition("bgmi", "Test championship", "2026-12-03", "2026-12-04");
  draft.status = "ongoing";
  draft.sources = [{ label: "Official archive", url: source, checkedAt }];
  draft.evidence = [{ field: "Dates", quote: "Dates confirmed", sourceUrl: source }];
  draft.teams = [
    { id: "one", name: "Team One", roster: [{id: "player", name: "Player One", role: "Player" }] },
    { id: "two", name: "Team Two", roster: [] },
  ];
  draft.stages = [{ id: "final", name: "Final", format: "Squad TPP", rules: [] }];
  draft.brMatches = [{ id: "match-1", stageId: "final", number: 1, map: "Erangel", startsAt: null, sourceUrl: source,
    results: [{ teamId: "one", placement: 1, eliminations: 3, points: 13 }, { teamId: "two", placement: 2, eliminations: 0, points: 4 }] }];
  draft.statistics = [{ id: "player-total", teamId: "one", playerId: "player", stageId: "final", matchId: null, sourceUrl: source, metrics: { eliminations: 3 } }];
  draft.broadcasts = [{ id:"video", url:"https://www.youtube.com/watch?v=test", title:"Finals", kind:"recording", sourceUrl:source }];
  draft.importReceipts = [{ sourceUrl:source, reference:"official-report", checkedAt, digest:"a".repeat(64), matches:1 }];
  return draft;
}

test("a source replacement checks dependencies, moves citations and preserves import receipts", async () => {
  const baseline = event();
  assert.deepEqual(countCompetitionSourceReferences(baseline, source), { results:2, broadcasts:1, evidence:1, awards:0, liveStatus:0, reports:1 });
  assert.throws(() => removeCompetitionSource(baseline, source), /linked/);
  assert.throws(() => editCompetitionSource(baseline, source, { url:replacement, label:"New report" }, checkedAt, false), /Confirm/);
  const next = editCompetitionSource(baseline, source, { url:replacement, label:"New report" }, checkedAt, true);
  assert.equal(next.evidence[0].sourceUrl, replacement);
  assert.equal(next.statistics[0].sourceUrl, replacement);
  assert.equal(next.broadcasts[0].sourceUrl, replacement);
  assert.equal(next.brMatches[0].results[0].points, 13);
  assert.deepEqual(next.importReceipts, baseline.importReceipts);
  assert.deepEqual(next.sources.map(row => [row.url, row.retired]), [[replacement, undefined], [source, true]]);
  assert.deepEqual(competitionSourceOptions(next.sources), [{ value:replacement, label:"New report" }]);
  assert.deepEqual(validateCompetition(next), []);
  await assert.rejects(prepareCompetitionResultsImport(next, "unused", "new-report", source, checkedAt), /active registered/);
  assert.equal(baseline.evidence[0].sourceUrl, source);
  next.evidence[0].sourceUrl = source;
  assert.ok(validateCompetition(next).includes("Add source evidence for this event."));
});

test("renaming preserves the verification date and an unused source can be removed", () => {
  const baseline = event();
  const rename = editCompetitionSource(baseline, source, { url:source, label:"Official match reports" }, "2026-12-04T00:00:00Z", false);
  assert.deepEqual(rename.sources[0], { url:source, label:"Official match reports", checkedAt });
  const newSource = editCompetitionSource(rename, null, { url:replacement, label:"Extra" }, checkedAt, false);
  assert.deepEqual(removeCompetitionSource(newSource,replacement).sources, rename.sources);
});

test("review includes exact score rows, standings and prize values with meaningful names", () => {
  const baseline = event();
  baseline.prizePool = "USD 100";
  baseline.standings = [{ stageId:"final", throughMatch:1, sourceUrl:source,
    rows:[{ teamId:"one", rank:1, played:1, wins:1, eliminations:3, points:13 }] }];
  const draft = structuredClone(baseline);
  draft.prizePool = "USD 120";
  draft.brMatches[0].results[0].points = 16;
  draft.standings[0].rows[0].points = 16;
  draft.statistics[0].metrics.eliminations = 6;
  const review = compareStudioDocuments(baseline,draft);
  assert.equal(review.length,4);
  assert.ok(review.some(change => change.field === "Prize pool" && change.before === "USD 100" && change.after === "USD 120"));
  assert.ok(review.some(change => change.section === "matches" && change.subject.includes("Match 1") && change.subject.includes("Team One") && change.before === 13 && change.after === 16));
  assert.ok(review.some(change => change.section === "points" && change.before === 13 && change.after === 16));
  assert.ok(review.some(change => change.section === "statistics" && change.before === 3 && change.after === 6));
  assert.deepEqual(compareStudioDocuments(draft, structuredClone(draft)), []);
  assert.ok(compareStudioDocuments(null,draft).some(change => change.field === "Prize pool" && change.before === undefined));
});

test("publication review includes team flags and rank division settings", () => {
  const baseline = event();
  const draft = structuredClone(baseline);
  draft.showTeamFlags = true;
  draft.teams[0].countryCode = "IN";
  draft.stages[0].standingsDisplay = {mode:"divisions",divisions:[{fromRank:1,toRank:3,label:"Advance to Grand Finals"}]};
  const review = compareStudioDocuments(baseline,draft);
  assert.ok(review.some(change => change.field === "Show team country flags" && change.after === true));
  assert.ok(review.some(change => change.field === "Team country" && change.after === "IN"));
  assert.ok(review.some(change => change.field === "Divisions" && change.after?.[0]?.toRank === 3));
});
