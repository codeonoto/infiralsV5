import assert from "node:assert/strict";
import test from "node:test";
import { emptyCompetition, validateCompetition } from "../src/lib/esports/automation-model.mjs";
import { applyCompetitionScoring } from "../src/lib/esports/competition-scoring.mjs";
import { csvScoreRows } from "../src/lib/esports/scorecard-csv.ts";
import { eventArticleNews } from "../src/lib/esports/article-coverage-model.ts";
import { competitionAwardRecipient, competitionRoster, namedAwardPlayer } from "../src/lib/esports/competition-roster.ts";
import { competitionDayBoards, competitionStageBoards, scorecardStandings } from "../src/lib/esports/competition-standings.ts";
import { prepareCompetitionResultsImport } from "../src/lib/esports/competition-results-import.ts";
import { competitionCombinedStageStatistics, competitionPlayerStageTotals, competitionPlayerStatistics } from "../src/lib/esports/competition-overview.ts";
import { applyScorecardPlayerEdits, scorecardPlayerKey, scorecardPlayerRows } from "../src/lib/esports/competition-player-scorecard.ts";
import { playerScorecardTemplate, readPlayerScorecardCsv } from "../src/lib/esports/player-scorecard-csv.ts";
import { competitionPublishIssues } from "../src/lib/esports/competition-publication.mjs";
import { competitionLifecycle, setCompetitionStatus } from "../src/lib/esports/automation-lifecycle.mjs";
import { projectCompetitionForTab } from "../src/lib/esports/competition-tab-projection.ts";
import { competitionSeriesScoreIssues } from "../src/lib/esports/competition-validation.mjs";
import { esportsCalendarFile, esportsMatchCalendar } from "../src/lib/esports/match-calendar.ts";
import { eventNewsCategories, filterEventNews } from "../src/lib/esports/event-news.ts";
import { esportsRouteData } from "../src/lib/esports/page-projection.ts";
import { esportsHref, esportsRoute, gameSelectionHref, normalizeEventTab } from "../src/lib/esports/section-navigation.ts";
import { competitionSections } from "../src/lib/esports/event-sections.ts";
import { standingsContext } from "../src/lib/esports/standings-context.ts";
import { esportsLiveViewHref, esportsViewerLocation } from "../src/lib/esports/viewer-location.ts";
import { competitionSwissRecord } from "../src/lib/esports/competition-swiss.ts";
import { competitionStagePaths, progressionPaths } from "../src/lib/esports/competition-progression.ts";
import { competitionPublicDocument } from "../src/lib/esports/competition-public-document.ts";

test("player CSV accepts partial match rows, keeps zero, and rejects staff and duplicate IDs", () => {
  const teams = [{ id: "alpha", name: "Team, Alpha", roster: [
    { id: "ace", name: "=Ace" }, { id: "reserve", name: "Reserve" }, { id: "coach", name: "Coach", isStaff: true },
  ] }];
  const matchId = "match-one";
  const [header, blankRow] = playerScorecardTemplate(matchId, teams).split("\r\n");
  assert.match(blankRow, /"Team, Alpha","'=Ace"/);
  assert.doesNotMatch(playerScorecardTemplate(matchId, teams), /coach/i);
  assert.throws(() => readPlayerScorecardCsv([header, blankRow].join("\n"), matchId, teams), /at least one player stat/);
  const row = ["match-one", "alpha", "ace", "Alpha", "Ace", "0", "", "2", "", "620"];
  const spreadsheetHeader = header.replaceAll('"', "").replaceAll(",", "\t");
  const pasted = spreadsheetHeader + "\n" + row.join("\t");
  const edits = readPlayerScorecardCsv(pasted, matchId, teams);
  assert.deepEqual(edits.get(scorecardPlayerKey("alpha", "ace")).metrics, { eliminations:"0", knocks:"2", survivalSeconds:"620" });
  assert.throws(() => readPlayerScorecardCsv(pasted + "\n" + row.join("\t"), matchId, teams), /each team and player pair once/);
  assert.throws(() => readPlayerScorecardCsv(pasted, "match-two", teams), /this match/);
  assert.throws(() => readPlayerScorecardCsv(pasted.replace("\tace\t", "\tcoach\t"), matchId, teams), /rostered player/);
  assert.throws(() => readPlayerScorecardCsv(pasted.replace("\t620", "\t-1"), matchId, teams), /whole numbers/);
});

test("scorecard edits preserve other matches, keep zero, and update complete stage totals", () => {
  const sourceUrl = "https://pubgesports.com/en/news/1234";
  const match = { id: "match-one", stageId: "final", sourceUrl, results: [{ teamId: "alpha" }] };
  const player = { teamId: "alpha", playerId: "ace", stageId: "final", sourceUrl };
  const first = { ...player, id: "recorded-one", matchId: match.id, metrics: { kills: 3, damage: 200, assists: 2 } };
  const second = { ...player, id: "recorded-two", matchId: "match-two", metrics: { eliminations: 2, damage: 100, assists: 1 } };
  const totals = { ...player, id: "official-stage", matchId: null, metrics: { eliminations: 5, damage: 300, matches: 2, assists: 3 } };
  const event = { format: "battle-royale", teams: [{ id: "alpha", roster: [
    { id: "ace" }, { id: "reserve" }, { id: "coach", isStaff: true },
  ] }], statistics: [first, second, totals] };
  const key = scorecardPlayerKey("alpha", "ace");
  const edits = new Map([[key, { teamId: "alpha", playerId: "ace", metrics: { eliminations: "0", damage: "", survivalSeconds: "620" } }],
    [scorecardPlayerKey("alpha", "reserve"), { teamId: "alpha", playerId: "reserve", metrics: { damage: "" } }]]);
  const statistics = applyScorecardPlayerEdits(event, match, edits);
  assert.equal(statistics.length, 3);
  assert.equal(statistics[1], second);
  assert.equal(statistics[2], totals);
  const updated = { ...event, statistics };
  assert.deepEqual(scorecardPlayerRows(updated, match).get(key).metrics,
    { eliminations: 0, damage: null, assists: 2, survivalSeconds: 620, matches: 1 });
  assert.equal(scorecardPlayerRows(updated, match).get(key).id, "recorded-one");
  assert.equal(applyScorecardPlayerEdits(updated, match, edits), statistics);
  const [stage] = competitionPlayerStageTotals(updated);
  assert.deepEqual([stage.metrics.eliminations, stage.metrics.damage, stage.metrics.mostEliminations, stage.metrics.zeroEliminationMatches,
    stage.metrics.fivePlusEliminationMatches], [2, null, 2, 1, 0]);
  const partial = { ...updated, statistics: statistics.filter(row => row.id !== second.id) };
  assert.equal(competitionPlayerStageTotals(partial)[0].metrics.eliminations, 5);
  assert.throws(() => applyScorecardPlayerEdits(event, match, new Map([[key, { ...edits.get(key), metrics: { damage: "-1" } }]])),
    /whole numbers/);
  assert.throws(() => applyScorecardPlayerEdits(event, match,
    new Map([[scorecardPlayerKey("alpha", "coach"), { teamId: "alpha", playerId: "coach", metrics: { damage: "9" } }]])), /rostered player/);
});

test("past events expose their published stages in Road to Final while respecting hidden tabs", () => {
  const event = { ...emptyCompetition("bgmi", "past-stage-test"), status:"completed", stages:[
    { id:"finals", name:"Finals", format:"battle-royale", rules:[] },
  ]};
  assert(competitionSections(event, false).includes("progression"));
  assert(!competitionSections(event, false, ["progression"]).includes("progression"));
  assert(!competitionSections({...event, stages:[]}, false).includes("progression"));
  const progression = projectCompetitionForTab(event, "progression");
  assert.deepEqual(progression.stages, event.stages);
});

test("published qualification routes distinguish direct paths and paths through a second stage", () => {
  const [path] = competitionStagePaths([
    {id:"green",name:"Group Green",advancement:[
      {targetStageId:"final",label:"Top three",places:3,teamIds:["a"]},
      {targetStageId:"last",label:"Places 4–11",places:8,teamIds:["b"]},
    ]},
    {id:"red",name:"Group Red",advancement:[{targetStageId:"last",label:"Places 4–11",places:8,teamIds:["c"]}]},
    {id:"last",name:"Last Chance",advancement:[{targetStageId:"final",label:"Top three",places:3,teamIds:["c"]}]},
    {id:"final",name:"Grand Finals",rules:[]},
  ]);
  assert.equal(path.id,"final");
  assert.equal(path.confirmed,2);
  assert.deepEqual(path.incoming.map(({edge})=>edge.from),["green","last"]);
  assert.deepEqual(path.incoming[1].incoming.map(({edge})=>edge.from),["green","red"]);
  assert.deepEqual(competitionStagePaths([{id:"final",name:"Finals",rules:[]}]),[]);
  assert.equal(competitionStagePaths([
    {id:"group",name:"Groups",advancement:[{targetStageId:"title",label:"Top six",places:6,teamIds:[]}]},
    {id:"title",name:"Championship",rules:[]},
    {id:"final",name:"Finals",rules:[]},
  ],"title")[0].id,"title");
  assert.deepEqual(progressionPaths(["a","b","c"],[
    {from:"a",to:"b",label:"Winner advances"},
    {from:"a",to:"c",label:"Loser advances"},
  ]),[]);
});

test("historical routes use exact published stage destinations and skip eliminated teams", () => {
  const [path] = competitionStagePaths([
    {id:"week",name:"Week 3",rules:["Group A · Top 4 · Grand Finals","Group C · Bottom 8 · Eliminated","Group B · Top 4 · Semi Finals - Group A"]},
    {id:"semi",name:"Semi Finals",rules:["Top 8 · Grand Finals","Bottom 12 · Elimination"]},
    {id:"final",name:"Grand Finals",rules:[]},
  ]);
  assert.deepEqual(path.incoming.map(({edge})=>edge.label),["Group A · Top 4","Top 8"]);
  assert.equal(path.incoming[1].incoming[0].edge.from,"week");
  assert.equal(path.confirmed,0);
});

test("the saved Road to Final destination must be a known terminal stage", () => {
  const event = emptyCompetition("bgmi","Qualification setup","2026-12-02","2026-12-08");
  event.stages = [
    {id:"groups", name:"Groups", format:"Battle royale", rules:[],
      advancement:[{targetStageId:"finals",label:"Top four",places:4,teamIds:[]}]},
    {id:"finals",name:"Finals",format:"Battle royale",rules:[]},
  ];
  const invalidDestination = value => validateCompetition({...event,progressionFinalStageId:value})
    .some(issue => issue.includes("Road to Final destination"));
  assert(!invalidDestination("finals"));
  assert(invalidDestination("groups"));
  assert(invalidDestination("missing"));
});

test("all-stage totals merge each team or player once per stage and preserve incomplete metrics", () => {
  const opening = { teamId:"alpha", playerId:"ace", stageId:"opening", metrics:{
    matches:4, eliminations:8, mostEliminations:4, damage:620, averageSurvivalSeconds:100, zeroEliminationMatches:1,
  }};
  const final = { teamId:"alpha", playerId:"ace", stageId:"final", metrics:{
    matches:2, eliminations:9, mostEliminations:6, averageSurvivalSeconds:160, zeroEliminationMatches:0,
  }};
  const [player,otherPlayer,otherTeam] = competitionCombinedStageStatistics([
    opening, final, {...opening}, {...opening,playerId:"reserve"}, {...final,teamId:"beta"},
  ]);
  assert.deepEqual(player.metrics,{
    matches:6, eliminations:17, mostEliminations:6, damage:null, averageSurvivalSeconds:120, zeroEliminationMatches:1,
  });
  assert.equal(otherPlayer.metrics.eliminations,8);
  assert.equal(otherTeam.metrics.eliminations,9);
  const [team] = competitionCombinedStageStatistics([opening,final,{...opening,metrics:{eliminations:99}}]
    .map(({teamId,stageId,metrics})=>({teamId,stageId,metrics})));
  assert.equal(team.metrics.matches,6);
  assert.equal(team.metrics.eliminations,null);
});

test("series rules accept a documented draw and include a starting map win in the final score", () => {
  const draw = { status:"completed", bestOf:2, allowDraw:true, teamIds:["a","b"], score:[1,1], maps:[{winnerId:"a"},{winnerId:"b"}] };
  assert.deepEqual(competitionSeriesScoreIssues(draw), []);
  assert.match(competitionSeriesScoreIssues({ ...draw, allowDraw:false })[0], /valid winning score/);
  assert.match(competitionSeriesScoreIssues({ ...draw, bestOf:3 })[0], /even Best of/);
  const lead = { status:"completed", bestOf:3, mapAdvantage:[1,0], teamIds:["a","b"], score:[2,1], maps:[{winnerId:"a"},{winnerId:"b"}] };
  assert.deepEqual(competitionSeriesScoreIssues(lead), []);
  assert.match(competitionSeriesScoreIssues({ ...lead, score:[1,2] })[0], /final series score/);
  assert.match(competitionSeriesScoreIssues({ ...lead, mapAdvantage:[1,1] })[0], /one team/);
});

function tournament() {
  const event = emptyCompetition("bgmi", "Test tournament", "2027-01-02", "2027-01-03");
  event.status = "ongoing";
  const url = "https://kraftonindiaesports.com/";
  event.sources = [{ url, label: "Announcement", checkedAt: "2027-01-01T00:00:00Z" }];
  event.evidence = [{ field: "Event", quote: "Tournament announcement", sourceUrl: url }];
  event.stages = [{ id: "finals", name: "Finals", format: "Battle royale", rules: [], groups: [{ name: "Group A", teamIds: ["a", "b"] }],
    scoring: { placementPoints: [10, 5], eliminationPoints: 2, tieBreakers: ["wins", "eliminations", "placementPoints"] } }];
  event.teams = [{id:"a",name:"Team A",roster:[]}, {id:"b",name:"Team B",roster:[]}];
  event.fixtures = [{ id:"m1",stageId:"finals",startsAt:"2027-01-02T12:00:00Z",label:"Match 1",sourceUrl:url,
    match:{number:1,map:"Erangel",teamIds:["a","b"]} }];
  event.brMatches = [{ id:"m1",stageId:"finals",startsAt:event.fixtures[0].startsAt,map:"Erangel",number:1,expectedTeams:2,sourceUrl:url,
    results:[{teamId:"a",placement:1,eliminations:4,points:null},{teamId:"b",placement:2,eliminations:1,points:null}] }];
  return event;
}

test("calendar exports upcoming published fixtures and folds UTF-8 reminder lines", () => {
  const event = tournament();
  const original = event.fixtures[0];
  event.name = "Événement भारत ".repeat(6).trim();
  event.fixtures.push({ ...original, id:"new", startsAt:"2027-01-03T12:00:00Z", broadcastUrl:"https://example.com/stream" },
    { ...original, id:"cancelled", startsAt:"2027-01-03T14:00:00Z", cancelled:true });
  const now = Date.parse("2027-01-02T00:00:00Z");
  const rows = esportsMatchCalendar([{id:event.id,game:event.game,published:event,checkedAt:new Date(now).toISOString()}], [], now);
  assert.equal(rows.length,1);
  assert.match(rows[0].href,/stage=finals&match=new#match-schedule/);
  const file = esportsCalendarFile(rows[0], "https://infirals.in", now, true);
  assert.match(file,/DTSTART:20270103T120000Z\r\n/);
  assert.match(file,/TRIGGER:-PT30M\r\n/);
  assert.ok(file.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  assert.ok(file.replace(/\r\n /g,"").includes(event.name));
  const fullDay = esportsCalendarFile({...rows[0],kind:"event",start:"2027-01-02",end:"2027-01-03"}, "https://infirals.in", now,true);
  assert.match(fullDay,/DTEND;VALUE=DATE:20270104\r\n/);
  assert.doesNotMatch(fullDay,/VALARM/);
});

test("dedicated calendars retain their route when switching games and scope the legacy schedule", () => {
  const path = esportsHref("pubgm", "calendar");
  assert.deepEqual(esportsRoute(["calendar"]), { view: "calendar" });
  assert.equal(gameSelectionHref(path, "bgmi"), "/esports/bgmi/calendar");
  assert.equal(gameSelectionHref("/esports/calendar", "cs2"), "/esports/cs2/calendar");

  const data = { events: [], scheduledEvents: [
    { id: "bgmi-legacy", game: "bgmi", startsOn: "2027-01-02", status: "Upcoming", name: "BGMI Event" },
    { id: "pubgm-legacy", game: "pubgm", startsOn: "2027-01-03", status: "Upcoming", name: "PUBG Mobile Event" },
  ] };
  const gameSchedule = esportsRouteData(data, "pubgm", "calendar").scheduledEvents;
  const entries = esportsMatchCalendar([], gameSchedule, Date.parse("2027-01-01T00:00:00Z"));
  assert.deepEqual(entries.map(({ game, href }) => ({ game, href })), [
    { game: "pubgm", href: "/esports/pubg-mobile/events/pubgm-legacy" },
  ]);
});

test("news category filters group legacy and Studio labels that only differ in casing", () => {
  const entries = [
    { id: "studio", category: "Competition", publishedOn: "2026-12-02" },
    { id: "legacy", category: "COMPETITION", publishedOn: "2026-12-01" },
    { id: "other", category: "Records", publishedOn: "2026-12-03" },
  ];
  assert.deepEqual(eventNewsCategories(entries), ["Competition", "Records"]);
  assert.deepEqual(filterEventNews(entries, { category: "Competition", event: "all", query: "", sort: "newest" })
    .map(({ id }) => id), ["studio", "legacy"]);
});

test("standings distinguish an explicit cutline from confirmed qualifiers and comparable rank movement", () => {
  const event = tournament();
  event.stages.push({ id:"worlds",name:"Worlds",format:"Battle royale",rules:[] });
  const route = { targetStageId:"worlds",label:"Confirmed route",places:1,teamIds:["b"],scope:"stage",points:"reset" };
  event.teams[0].qualification = "Regional qualifier winner";
  event.stages[0].advancement = [route];
  const prior = {stageId:"finals",recordedOn:"2027-01-02",throughMatch:1,rows:[{ teamId:"a",rank:2 }]};
  const board = {stageId:"finals",recordedOn:"2027-01-03",throughMatch:2,rows:[{ teamId:"a",rank:1 }]};
  event.standings = [prior,board];
  assert.equal(standingsContext(event,board,false).cut,undefined);
  route.topRanked = true;
  const context = standingsContext(event,board,false);
  assert.equal(context.cut,1);
  assert.deepEqual([...context.qualified],["b"]);
  assert.equal(context.previousRanks.get("a"),2);
  assert.equal(standingsContext(event,board,true).cut,undefined);
  assert.equal(standingsContext(event,{...board,lobby:"Group A"},false).cut,undefined);
  assert.deepEqual(validateCompetition({...event,standings:[]}),[]);
});

test("public awards wait for event completion and shared locations keep stable IDs only", () => {
  const event = tournament();
  event.awards = [{title:"Grand Finals MVP",recipient:"Early record"},{title:"Opening day winner",recipient:"Confirmed"}];
  const awards = projectCompetitionForTab(event,"awards").awards;
  assert.deepEqual(awards.map(row => row.title),["Opening day winner"]);
  assert.equal(projectCompetitionForTab({...event,status:"completed"},"awards").awards.length,2);
  const summary = {id:event.id,status:"ongoing"};
  assert.equal(competitionPublicDocument(summary),summary);
  const target = esportsViewerLocation({event:["news-event","ignored"],stage:"group-1",day:"2027-01-02",team:"///bad"});
  assert.equal(esportsLiveViewHref("pubgm",target),"/esports/pubg-mobile?event=news-event&stage=group-1&day=2027-01-02");
});

test("Swiss records count completed series, with reported and unscheduled results excluded", () => {
  const event = tournament(), stage = {...event.stages[0], format:"Swiss system"};
  event.series = [
    {stageId:stage.id,teamIds:["a","b"],score:[2,1],status:"completed"},
    {stageId:stage.id,teamIds:["a","b"],score:[0,2],status:"reported"},
    {stageId:stage.id,teamIds:["a","b"],score:[1,1],status:"completed",allowDraw:true},
    {stageId:"other",teamIds:["a","b"],score:[0,2],status:"completed"},
  ];
  assert.deepEqual(competitionSwissRecord(event,stage), [{id:"a",wins:1,losses:0,draws:1},{id:"b",wins:0,losses:1,draws:1}]);
  assert.deepEqual(competitionSwissRecord(event,event.stages[0]),[]);
});

test("a scheduled match can receive real placements and use explicit points rules", () => {
  const event = tournament();
  assert.deepEqual(validateCompetition(event), []);
  const computed = applyCompetitionScoring(event);
  assert.deepEqual(computed.brMatches[0].results.map(row => row.points), [18, 7]);
  assert.deepEqual(computed.standings[0].rows.map(row => [row.teamId, row.rank, row.points]), [["a", 1, 18], ["b", 2, 7]]);
  assert.deepEqual(validateCompetition(computed), []);
  assert.deepEqual(applyCompetitionScoring(computed), computed);
  const incorrectRoster = structuredClone(event);
  incorrectRoster.fixtures[0].match.teamIds[0] = "b";
  assert.ok(validateCompetition(incorrectRoster).some(error => error.includes("participants")));
});

test("keyed CSV can be reordered and rejects wrong match or duplicate teams", () => {
  const header = "matchId,teamId,place,eliminations,points";
  assert.deepEqual(csvScoreRows(header+"\nm1,b,2,0,\nm1,a,1,8,10", "m1", ["a", "b"]), [["1","8","10"],["2","0",""]]);
  assert.throws(() => csvScoreRows(header+"\nm2,a,2,0,\nm1,a,1,8,10", "m1", ["a", "b"]), /exported match ID/);
});

test("results reports validate the entire lobby and apply once without exposing the private receipt", async () => {
  const event = tournament(), url = event.sources[0].url, checked = "2027-01-03T01:00:00Z";
  const header = "matchId,teamId,place,eliminations,points";
  const input = header + "\nm1,a,1,5,\nm1,b,2,1,";
  await assert.rejects(prepareCompetitionResultsImport(event, header + "\nm1,a,1,5,", "REPORT-1", url, checked), /every registered team/);
  const reviewed = await prepareCompetitionResultsImport(event, input, "REPORT-1", url, checked);
  assert.deepEqual(reviewed.changes, [{ id:"m1", match:"Match 1 · Erangel", differences:[
    { id:"a", label:"Team A", before:"Place 1 · 4 elims · — pts", after:"Place 1 · 5 elims · 20 pts" },
    { id:"b", label:"Team B", before:"Place 2 · 1 elims · — pts", after:"Place 2 · 1 elims · 7 pts" },
  ] }]);
  assert.equal(reviewed.document.brMatches[0].results[0].points, 20);
  assert.equal(event.brMatches[0].results[0].points, null);
  assert.equal(reviewed.document.importReceipts[0].sourceUrl, url);
  assert.equal(projectCompetitionForTab(reviewed.document, "matches").importReceipts, undefined);
  await assert.rejects(prepareCompetitionResultsImport(reviewed.document, header + "\nm1,b,2,1,\nm1,a,1,5,", "REPORT-1", url, checked), /already in the draft history/);
  await assert.rejects(prepareCompetitionResultsImport(reviewed.document, input.replace("1,5,", "1,6,"), "REPORT-1", url, checked), /different results/);
});

test("tactical imports review individual maps and reject scores that contradict the registered teams", async () => {
  const event = emptyCompetition("cs2", "Series event", "2027-01-02", "2027-01-03");
  const url = "https://blast.tv/", checked = "2027-01-03T01:00:00Z";
  event.status = "ongoing";
  event.sources = [{ url, label: "Match report", checkedAt: checked }];
  event.evidence = [{ field: "Event", quote: "Organizer match report", sourceUrl: url }];
  event.teams = [{ id: "a", name: "Team A", roster: [] }, { id: "b", name: "Team B", roster: [] }];
  event.stages = [{ id: "final", name: "Final", format: "Best of one", rules: [] }];
  event.series = [{ id: "series-1", stageId: "final", teamIds: ["a", "b"], startsAt: null, bestOf: 1, status: "scheduled",
    score: [null, null], nextSeriesId: null,
    maps:[{id:"dust",name:"Dust II",mode:null,score:[null,null],winnerId:null,sourceUrl:url,roundWinners:["a","b","a"]}], sourceUrl: url }];
  const report = { eventId: event.id, series: [{ id: "series-1", score: [1, 0],
    maps: [{ id: "dust", name: "Dust II", mode: null, score: [13, 9], winnerId: "a", status: "completed" }] }] };
  const result = await prepareCompetitionResultsImport(event, JSON.stringify(report), "FINAL", url, checked);
  assert.deepEqual(result.changes[0].differences.map(({ label, after }) => [label, after]), [
    ["Series result", "1 – 0 · completed"], ["Map 1", "Dust II · 13 – 9 · completed · Team A"],
  ]);
  assert.equal(event.series[0].status, "scheduled");
  assert.deepEqual(result.document.series[0].maps[0].roundWinners,["a","b","a"]);
  const invalidRounds = structuredClone(result.document);
  invalidRounds.series[0].maps[0].roundWinners = Array(10).fill("b");
  assert.ok(validateCompetition(invalidRounds).some(issue => issue.includes("recorded round wins")));
  report.series[0].maps[0].winnerId = "b";
  await assert.rejects(prepareCompetitionResultsImport(event, JSON.stringify(report), "FINAL", url, checked), /map scores, winner/i);
});

test("daily standings include results only through the selected day", () => {
  const event = tournament();
  const first = event.brMatches[0];
  first.playedOn = "2027-01-02";
  event.brMatches.push({ ...first, id:"m2", playedOn:"2027-01-03", number:2, results: first.results.toReversed() });
  const board = competitionDayBoards(event, "finals", "2027-01-02")[0];
  assert.equal(board.throughMatch, 1);
  assert.equal(board.rows[0].points, 18);
  assert.equal(competitionDayBoards(event, "finals", "2027-01-03")[0].throughMatch, 2);
  assert.deepEqual(competitionDayBoards(event, "bad-stage", "2027-01-02"), []);
});

test("archived bonus points and the last recorded match decide a tied standings result", () => {
  const event = tournament();
  event.stages[0].scoring = { placementPoints: [10, 6], eliminationPoints: 1, tieBreakers: ["wins", "lastMatchPlacement"] };
  const first = { ...event.brMatches[0], results: [
    { teamId: "a", placement: 1, eliminations: 0, bonusPoints: 2, points: null },
    { teamId: "b", placement: 2, eliminations: 2, points: null },
  ] };
  const second = { ...first, id: "m2", number: 2, results: [
    { teamId: "a", placement: 2, eliminations: 0, points: null },
    { teamId: "b", placement: 1, eliminations: 0, points: null },
  ] };
  event.brMatches = [second, first];
  const calculated = applyCompetitionScoring(event);
  assert.deepEqual(calculated.standings[0].rows.map(row => [row.teamId, row.points, row.bonusPoints]), [["b", 18, undefined], ["a", 18, 2]]);
});

test("coverage keeps the article URL and separate publication and verification dates", () => {
  const event = tournament();
  event.articleLinks = [{id:"article",verifiedOn:"2027-01-05"},{id:"removed",verifiedOn:null}];
  const cards = [{id:"article",path:"/news/esports/event-coverage",title:"Coverage",summary:"Summary",kind:"news",publishedAt:"2027-01-03T10:00:00Z"}];
  const rows = eventArticleNews(event,cards);
  assert.equal(rows.length,1);
  assert.equal(rows[0].articlePath,cards[0].path);
  assert.equal(rows[0].publishedOn,"2027-01-03");
  assert.equal(rows[0].verifiedOn,"2027-01-05");
});

test("event presentation fields preserve roster roles and published award photos", () => {
  const event = tournament();
  event.status = "completed";
  event.overview = "Tournament overview";
  event.prizeBreakdown = {team:"INR 1000",individual:null};
  event.teams[0].roster = [{id:"p1",name:"Player one",role:"IGL"},{id:"p2",name:"Player two",role:"Coach"}];
  event.awards = [{title:"MVP",recipient:"Player one",sourceUrl:event.sources[0].url,photoSrc:"/assets/award.webp"}];
  assert.deepEqual(validateCompetition(event), []);
  assert.deepEqual(competitionRoster(event.teams[0]).map(({isIgl,isStaff})=>[isIgl,isStaff]), [[true,false],[false,true]]);
  assert.equal(projectCompetitionForTab(event,"awards").awards[0].photoSrc,"/assets/award.webp");
  event.awards[0].photoSrc = "//example.com/award.webp";
  assert.ok(validateCompetition(event).some(error=>error.includes("award photo")));
});

test("the awards tab receives the five leading stage totals and the overview omits player stats", () => {
  const event = tournament();
  event.statistics = [
    ...Array.from({length:8},(_,i)=>({id:"total-"+i,teamId:"a",playerId:"p"+i,stageId:"finals",matchId:null,metrics:{eliminations:i}})),
    {id:"single-match",teamId:"a",playerId:"p0",stageId:"finals",matchId:"m1",metrics:{eliminations:99}},
    {id:"another-stage",teamId:"a",playerId:"p0",stageId:"qualifier",matchId:null,metrics:{eliminations:100}},
  ];
  const overview = projectCompetitionForTab(event,"overview");
  assert.deepEqual(overview.statistics,[]);
  assert.deepEqual(overview.brMatches,[]);
  assert.deepEqual(projectCompetitionForTab(event,"awards").statistics.map(row=>row.id),["total-7","total-6","total-5","total-4","total-3"]);
});

test("retired format links open Overview with the published scoring rules", () => {
  const event = tournament();
  assert.equal(normalizeEventTab("format"), "overview");
  assert.equal(competitionSections(event, false).includes("format"), false);
  const overview = projectCompetitionForTab(event, "format");
  assert.deepEqual(overview.stages[0].scoring, event.stages[0].scoring);
  assert.deepEqual(overview.brMatches, []);
});

test("legacy awards keep the published recipient name when only their team is linked", () => {
  const event = tournament();
  const team = event.teams[0];
  assert.equal(competitionAwardRecipient(event,{recipient:"Published player",recipientTeamId:team.id}),"Published player");
  assert.equal(competitionAwardRecipient(event,{recipient:team.name,recipientTeamId:team.id}),team.name);
});

test("legacy award stats link to one matching roster player", () => {
  const player = {id:"player",name:"Player",isStaff:false,role:"Player",isIgl:false};
  const staff = {id:"staff",name:"PLAYER",isStaff:true,role:"Coach",isIgl:false};
  assert.equal(namedAwardPlayer([player,staff]," player "),player);
  assert.equal(namedAwardPlayer([player],"PlayerX"),undefined);
  assert.equal(namedAwardPlayer([player,{...player,id:"duplicate"}],"player"),undefined);
});

test("scorecard projections keep fixed lobbies separate and preserve an official standings table", () => {
  const event = tournament();
  event.teams.push({id:"c",name:"Team C",roster:[]}, {id:"d",name:"Team D",roster:[]});
  const firstMatch = event.brMatches[0];
  firstMatch.results = firstMatch.results.map(row => ({ ...row, points: 5 }));
  event.brMatches.push({ ...firstMatch, id:"m2", results:firstMatch.results.map((row,index) => ({ ...row, teamId:index ? "d" : "c" })) });
  const boards = scorecardStandings(event, "finals");
  assert.deepEqual(boards.map(board => board.rows.map(row => [row.teamId,row.rank])), [[["a",1],["b",1]],[["c",1],["d",1]]]);
  assert.ok(boards.every(board => board.scorecardsOnly));
  event.standings = [{ ...boards[0], scorecardsOnly: undefined }];
  assert.deepEqual(competitionStageBoards(event,"finals"),event.standings);
});

test("configured group scoring publishes each group independently", () => {
  const event = tournament();
  event.teams.push({id:"c",name:"Team C",roster:[]}, {id:"d",name:"Team D",roster:[]});
  event.stages[0].groups.push({name:"Group B",teamIds:["c","d"]});
  event.stages[0].scoring.byGroup=true;
  const firstMatch=event.brMatches[0];
  event.brMatches.push({ ...firstMatch, id:"m2", number:2, results:firstMatch.results.map((row,index)=>({...row,teamId:index?"d":"c"})) });
  const scored=applyCompetitionScoring(event);
  assert.deepEqual(validateCompetition(scored),[]);
  assert.deepEqual(competitionStageBoards(scored,"finals").map(board=>[board.lobby,...board.rows.map(row=>row.teamId)]),
    [["Group A","a","b"],["Group B","c","d"]]);
});

test("public top eliminators include reliable per-match totals when archived totals are absent", () => {
  const event = tournament();
  event.statistics = [
    { id:"p-m1", playerId:"p", teamId:"a", stageId:"finals", matchId:"m1", metrics:{eliminations:4}},
    { id:"p-m2", playerId:"p", teamId:"a", stageId:"finals", matchId:"m2", metrics:{eliminations:2}},
    { id:"unreported", playerId:"other", teamId:"a", stageId:"finals", matchId:"m1", metrics:{eliminations:null}},
  ];
  assert.deepEqual(competitionPlayerStageTotals(event)[0].metrics, {
    matches:2, eliminations:6, mostEliminations:4, zeroEliminationMatches:0, fivePlusEliminationMatches:0,
  });
  assert.deepEqual(projectCompetitionForTab(event,"awards").statistics.map(row=>row.metrics.eliminations),[6]);
});

test("shared stage totals use unique match rows and preserve gaps in verified metrics", () => {
  const event = tournament();
  const identity = { playerId:"p", teamId:"a", stageId:"finals" };
  event.statistics = [
    { ...identity, id:"p-m1", matchId:"m1", metrics:{eliminations:5, damage:400, assists:0} },
    { ...identity, id:"duplicate-m1", matchId:"m1", metrics:{eliminations:5, damage:400, assists:0} },
    { ...identity, id:"p-m2", matchId:"m2", metrics:{eliminations:1, damage:300, assists:null} },
    { ...identity, id:"p-totals", matchId:null, metrics:{matches:2, eliminations:6} },
  ];
  assert.equal(competitionPlayerStatistics(event).length, 3);
  let [total] = competitionPlayerStageTotals(event);
  assert.equal(total.metrics.damage, 700);
  assert.equal(total.metrics.assists, undefined);
  assert.equal(total.metrics.fivePlusEliminationMatches, 1);
  assert.ok(validateCompetition(event).some(issue => issue.includes("one player statistics record")));
  event.statistics[3].metrics.matches = 3;
  [total] = competitionPlayerStageTotals(event);
  assert.deepEqual(total.metrics, {matches:3, eliminations:6});
  event.statistics[1].metrics.damage = 401;
  assert.equal(competitionPlayerStatistics(event)[0].metrics.damage, null);
});

test("PUBG PC uses the same elimination column for source-reported kills", () => {
  const event = tournament();
  event.game = "pubg";
  event.statistics = [{ id:"p-totals", playerId:"p", teamId:"a", stageId:"finals", matchId:null,
    metrics:{ kills:5, matches:3, damage:1020 } }];
  assert.deepEqual(competitionPlayerStageTotals(event)[0].metrics, { eliminations:5, matches:3, damage:1020 });
  assert.equal(event.statistics[0].metrics.kills, 5);
});

test("completed events need results before publish, while a calendar draft can be announced", () => {
  const event = tournament();
  event.brMatches = [];
  event.status = "upcoming";
  assert.deepEqual(competitionPublishIssues(event),[]);
  event.status = "completed";
  assert.equal(competitionPublishIssues(event)[0].section,"matches");
  event.podium = [{ id: "first", teamId: "a", rank: 1, prizeInr: 0 }];
  assert.equal(competitionPublishIssues(event)[0].section,"matches");
  event.lifecycle = { sourceState: "completed", sourceUrl: event.sources[0].url, observedAt: "2027-01-03T01:00:00Z" };
  assert.deepEqual(competitionPublishIssues(event),[]);
});

test("Studio status keeps source evidence and live controls expire or end when scores arrive", () => {
  const event = tournament();
  event.brMatches = [];
  event.lifecycle = { sourceState:"completed", sourceUrl:event.sources[0].url, observedAt:"2027-01-01T00:00:00Z" };
  event.status = "completed";
  const edited = setCompetitionStatus(event,"ongoing","2027-01-02T12:00:00Z");
  assert.equal(edited.lifecycle.sourceState,"completed");
  edited.lifecycle.matchControl = { id:"m1",state:"live",at:"2027-01-02T12:00:00Z" };
  assert.equal(competitionLifecycle(edited,"2027-01-02T12:05:00Z").matchLive,true);
  assert.equal(competitionLifecycle(edited,"2027-01-02T12:15:00Z").matchState,"result-pending");
  edited.brMatches = tournament().brMatches;
  assert.equal(competitionLifecycle(edited,"2027-01-02T12:05:00Z").matchState,"completed");
  assert.equal(competitionLifecycle(edited,"2027-01-02T12:05:00Z").matchLive,false);
});
