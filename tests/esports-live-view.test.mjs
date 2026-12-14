import assert from "node:assert/strict";
import test from "node:test";
import { competitionLiveDays, competitionLivePublication, competitionLiveView } from "../src/lib/esports/competition-live-view.ts";
import { competitionScorecard, competitionScorecardHref, competitionTeamMatches } from "../src/lib/esports/competition-scorecard.ts";
import { competitionTeamProfile } from "../src/lib/esports/competition-team-profile.ts";
import { competitionStageReport, competitionMatchReport, competitionPlayerReport } from "../src/lib/esports/competition-entity-report.ts";
import { standingOutcomeColor, standingRouteBadge, standingsContext, standingsDividers } from "../src/lib/esports/standings-context.ts";
import { standingsDisplayIssues, validateCompetition } from "../src/lib/esports/competition-validation.mjs";
import { competitionLifecycle } from "../src/lib/esports/automation-lifecycle.mjs";
import { competitionListingCategory } from "../src/lib/esports/competition-listing.ts";
import { competitionCardPodium } from "../src/lib/esports/event-podium.ts";
import { competitionPlayerRadars, competitionPointsByMap, competitionPointsByMatch } from "../src/lib/esports/competition-report-charts.ts";

const now = Date.parse("2026-12-03T12:00:00Z");
const fixture = (id, startsAt, extra = {}) => ({ id, stageId: "groups", label: id, startsAt, ...extra });
const event = overrides => ({
  teams: [], stages: [{ id: "groups" }, { id: "finals" }], fixtures: [], series: [], brMatches: [], standings: [], ...overrides,
});

test("team report stages require published participation and keep other teams’ stats out", () => {
  const sourceUrl = "https://esports.pubgmobile.com/";
  const team = { id:"a",name:"Alpha",roster:[{id:"p",name:"Player One",role:"IGL"}] };
  const saved = event({format:"battle-royale",teams:[team,{id:"b",name:"Beta",roster:[]}],stages:[
    {id:"groups",name:"Groups",groups:[{name:"Group A",teamIds:["a","b"]},{name:"Group B",teamIds:[]}],schedule:{days:[{day:2,date:"2026-12-03"}]},
      advancement:[{targetStageId:"finals",teamIds:["a"]}]}, {id:"finals",name:"Finals"}, {id:"elimination",name:"Last Chance"},
  ],
  brMatches:[{id:"match",stageId:"groups",map:"Erangel",dayNumber:2,results:[
    {teamId:"a",placement:1,eliminations:4,points:14},{teamId:"b",placement:2,eliminations:2,points:7},
  ]}],
  statistics:[{id:"player",teamId:"a",playerId:"p",stageId:"groups",matchId:null,sourceUrl,metrics:{eliminations:4}},
    {id:"other",teamId:"b",playerId:"other",stageId:"elimination",matchId:null,sourceUrl,metrics:{eliminations:99}}],
  teamStatistics:[{id:"team",teamId:"a",stageId:"groups",sourceUrl,metrics:{damage:100}}]});
  const report = competitionTeamProfile(saved,"a","groups");
  assert.deepEqual(report.stages.map(stage => stage.id),["groups","finals"]);
  assert.deepEqual(report.stages[0].stats,{damage:100});
  assert.deepEqual(report.stages[0].players,[{id:"p",name:"Player One",metrics:{eliminations:4}}]);
  assert.equal(report.team.roster[0].isIgl,true);
  assert.equal(report.matches[0].total,14);
  assert.equal(competitionTeamProfile(saved,"a","elimination").stageId,"finals");
  const card = competitionScorecard(saved,"match");
  assert.deepEqual([card.group,card.dayNumber,card.date],["Group A",2,"2026-12-03"]);
  assert.equal(competitionScorecardHref("/esports/example?tab=matches&stage=old&day=2026-12-01","match","groups",card.date),
    "/esports/example?tab=matches&stage=groups&day=2026-12-03&match=match#match-scorecard");
});

test("viewer stage and player reports use exact event IDs and omit unrelated stats and rosters", () => {
  const team = (id,name) => ({id,name,roster:[{id:"p",name:"Same player ID",role:"Player"}]});
  const saved = event({
    game:"bgmi", format:"battle-royale", teams:[team("a","Alpha"),team("b","Beta")],
    stages:[{id:"groups",name:"Groups",format:"Battle royale",rules:[],groups:[{name:"Group 1",teamIds:["a"]}]},{id:"finals",name:"Finals",rules:[]}],
    fixtures:[fixture("match",null),{...fixture("later",null),stageId:"finals"}],
    brMatches:[{id:"match",stageId:"groups",map:"Rondo",number:1,results:[{teamId:"a",placement:1,eliminations:0,points:10}]}],
    statistics:[
      {id:"a1",teamId:"a",playerId:"p",stageId:"groups",matchId:"match",metrics:{eliminations:0}},
      {id:"b1",teamId:"b",playerId:"p",stageId:"groups",matchId:"match",metrics:{eliminations:99}},
    ],
  });
  const stage = competitionStageReport(saved,"groups");
  assert.deepEqual(stage.matches.map(row=>[row.id,row.status]),[["match","Results"]]);
  assert.equal(stage.matches[0].map,"Rondo");
  assert.equal(stage.matches[0].winner.name,"Alpha");
  assert.equal(stage.matches[0].points,10);
  assert.equal(stage.matches[0].finishPoints,0);
  assert.equal(stage.groups[0].teams[0].roster,undefined);
  assert.deepEqual(competitionPlayerReport(saved,"a","p").stages[0].metrics, {
    matches:1, eliminations:0, mostEliminations:0, zeroEliminationMatches:1, fivePlusEliminationMatches:0,
  });
  assert.deepEqual(competitionPlayerReport(saved,"a","p").stages[0].matches.map(row=>row.label),["Match 1 · Rondo"]);
  assert.equal(competitionPlayerReport(saved,"a","p").stages[0].matches[0].map,"Rondo");
  assert.equal(competitionPlayerReport(saved,"a","absent"),undefined);
  assert.equal(competitionMatchReport(saved,"later").type,"fixture");
  assert.equal(competitionMatchReport(saved,"match").type,"scorecard");
  assert.equal(competitionMatchReport(saved,"missing"),undefined);
});

test("the player radar is scaled to the team's published stage totals", () => {
  const saved = event({
    game:"pubgm", format:"battle-royale",
    teams:[{id:"a",name:"Alpha",roster:[{id:"p",name:"Player",role:"Player"},{id:"q",name:"Teammate",role:"Player"}]}],
    stages:[{id:"groups",name:"Groups",rules:[]}],
    metricOrder:{player:["damage","knocks","eliminations"],team:[]},
    statistics:[
      {id:"p",teamId:"a",playerId:"p",stageId:"groups",matchId:null,metrics:{eliminations:0,damage:500,knocks:2}},
      {id:"q",teamId:"a",playerId:"q",stageId:"groups",matchId:null,metrics:{eliminations:5,damage:1000,knocks:2}},
      {id:"other",teamId:"b",playerId:"r",stageId:"groups",matchId:null,metrics:{eliminations:10,damage:10000,knocks:8}},
    ],
  });
  const [stage] = competitionPlayerReport(saved,"a","p").stages;
  assert.deepEqual(stage.radar,[
    {key:"eliminations",ratio:0}, {key:"damage",ratio:.5}, {key:"knocks",ratio:1},
    {key:"assists",ratio:null}, {key:"survivalSeconds",ratio:null}, {key:"matches",ratio:null},
  ]);
  assert.equal(stage.matches.length,0);
});

test("tactical team reports include only their own series and preserve the recorded map data in match reports", () => {
  const saved = event({game:"valorant",format:"tactical",teams:[
    {id:"a",name:"Alpha",roster:[{id:"p",name:"Player",role:"Duelist"}]},{id:"b",name:"Beta",roster:[]},{id:"c",name:"Gamma",roster:[]},
  ],series:[{id:"series",stageId:"groups",teamIds:["a","b"],status:"completed",score:[1,0],maps:[
    {id:"map",name:"Ascent",mode:null,score:[13,8],agentPicks:[{teamId:"a",playerId:"p",agent:"Jett"}],roundWinners:["a","b"]},
  ]},{id:"other",stageId:"finals",teamIds:["b","c"],status:"scheduled",maps:[]}]});
  assert.deepEqual(competitionTeamProfile(saved,"a").series.map(series=>series.id),["series"]);
  assert.equal(competitionTeamProfile(saved,"a").stageId,"groups");
  const match=competitionMatchReport(saved,"series");
  assert.equal(match.series.maps[0].players[0].label,"Player");
  assert.deepEqual(match.series.maps[0].roundWinners,["a","b"]);
});

test("standings only show dated advancement and elimination outcomes on applicable day views", () => {
  const groups = {id:"groups",name:"Groups",outcomesOn:"2026-12-04",eliminatedTeamIds:["c"],advancement:[
    {targetStageId:"finals",teamIds:["a"],standingsBadgeColor:"#6151b0"},{targetStageId:"chance",teamIds:["b"]},
    {targetStageId:"chance",teamIds:["d"],standingsBadge:"hidden"},
  ],eliminatedBadgeColor:"#b65567"};
  const saved = event({stages:[groups,{id:"finals",name:"Grand Finals"},{id:"chance",name:"Last Chance"}]});
  const board = {stageId:"groups",recordedOn:"2026-12-02"};
  assert.equal(standingsContext(saved,board,true).outcomes.size,0);
  const visible = standingsContext(saved,{...board,recordedOn:"2026-12-04"},true).outcomes;
  assert.deepEqual([...visible],[["a",[{label:"Grand Finals",tone:"advance",color:"#6151b0"}]],["b",[{label:"Last Chance",tone:"second-chance"}]],
    ["c",[{label:"Eliminated",tone:"eliminated",color:"#b65567"}]]]);
  assert.equal(standingOutcomeColor(visible.get("a")[0]),"#6151b0");
  assert.equal(standingOutcomeColor(visible.get("b")[0]),"#a67822");
  assert.equal(standingRouteBadge("advance","Last Chance"),"advance");
  assert.equal(standingOutcomeColor({tone:"eliminated",color:"white"}),"#b83943");
  assert.equal(standingsContext(saved,board,false).outcomes.size,3);
});

test("report charts preserve recorded zeroes, keep unscored matches as gaps and compare maps by average", () => {
  const row = (id, map, number, date, total) => ({match:{id,label:`Match ${number} · ${map}`},map,number,date,total});
  const rows = [
    row("c","Miramar",1,"2026-12-04",9), row("b","Erangel",2,"2026-12-03",null),
    row("a","ERANGEL",1,"2026-12-03",0), row("d","Erangel",2,"2026-12-04",12),
  ];
  assert.deepEqual(competitionPointsByMatch(rows).map(point=>[point.id, point.points]),[["a",0],["b",null],["c",9],["d",12]]);
  assert.deepEqual(competitionPointsByMap(rows).map(map=>[map.id,map.matches,map.average]),[["miramar",1,9],["erangel",2,6]]);
  assert.deepEqual(competitionPointsByMatch([row("x","Miramar",1,null,9),row("y","Erangel",1,null,0)]),[]);
});

test("rank divisions and Smash Point use published ranks and custom labels", () => {
  const qualified = {fromRank:1,toRank:3,label:"Grand Finals",color:"#238653"};
  const lastChance = {fromRank:4,toRank:11,label:"Last Chance"};
  const display = {mode:"divisions",divisions:[qualified,lastChance],smash:{points:80,label:"Smash eligible"}};
  assert.deepEqual(standingsDisplayIssues(display),[]);
  assert.match(standingsDisplayIssues({...display,divisions:[qualified,{...lastChance,fromRank:3}]}).join(),/cannot overlap/);
  const board = [100,90,80,76,51].map((points,index) => ({rank:index+1,points}));
  assert.deepEqual([...standingsDividers(display,board)],[[3,[
    {context:"Ranks 1–3",label:"Grand Finals",color:"#238653"},{context:"80 pts",label:"Smash eligible",color:undefined},
  ]]]);
  assert.equal(standingsDividers({...display,mode:"badges"},board).size,0);
});

test("standings search keeps each visible division's original rank range and Smash cutoff", () => {
  const display = {
    mode:"divisions",
    divisions:[{fromRank:1,toRank:3,label:"Grand Finals"},{fromRank:4,toRank:5,label:"Last Chance"}],
    smash:{points:80,label:"Smash eligible"},
  };
  const board = [100,90,80,76,51].map((points,index) => ({rank:index+1,points}));
  assert.deepEqual([...standingsDividers(display,board,[board[1],board[3]])],[
    [2,[
      {context:"Ranks 1–3",label:"Grand Finals",color:undefined},
      {context:"80 pts",label:"Smash eligible",color:undefined},
    ]],
    [4,[{context:"Ranks 4–5",label:"Last Chance",color:undefined}]],
  ]);
  assert.equal(standingsDividers(display,board,[]).size,0);
});

test("player radars share stage scales and distinguish missing stats from recorded zeroes", () => {
  const players = [
    {id:"a", name:"A", metrics:{matches:4, eliminations:0, damage:250}},
    {id:"b", name:"B", metrics:{matches:8, eliminations:12}},
  ];
  const reports = competitionPlayerRadars(players,["eliminations","damage","matches"]);
  assert.deepEqual(reports.map(player => player.axes.map(axis => axis.ratio)),[[0,1,.5],[1,null,1]]);
  assert.deepEqual(reports[1].stats.map(stat => stat.key),["eliminations","matches"]);

  const scorecardOnly = competitionPlayerRadars(players,["matches","eliminations"]);
  assert.deepEqual(scorecardOnly.map(player => player.stats.at(-1)),[
    {key:"eliminationsPerMatch",value:0}, {key:"eliminationsPerMatch",value:1.5},
  ]);
  assert.equal(competitionPlayerRadars([{id:"a",name:"A",metrics:{matches:0,eliminations:0}}],["matches","eliminations"])[0].axes.length,2);
});

test("a scorecard preserves finishing place, match-scoped replays, and stable links", () => {
  const saved = event({
    brMatches: [{ id: "record", stageId: "groups", playedOn: "2026-12-03", map: "Rondo", results: [
      { teamId: "more-points", placement: 2, eliminations: 15, points: 21 },
      { teamId: "winner", placement: 1, eliminations: 5, points: 15 },
    ] }],
    broadcasts: [
      { kind: "recording", stageId: "groups", matchId: "different", airedOn: "2026-12-03", url: "wrong" },
      { kind: "recording", stageId: "groups", airedOn: "2026-12-03", url: "day" },
      { kind: "recording", stageId: "groups", matchId: "record", airedOn: "2026-12-03", url: "exact" },
    ],
  });
  const scorecard = competitionScorecard(saved, "record");
  assert.equal(scorecard.order, "placement");
  assert.equal(scorecard.rows[0].teamId, "winner");
  assert.deepEqual(scorecard.replay, { url: "exact", match: true });
  assert.deepEqual(competitionScorecard({ ...saved, broadcasts: saved.broadcasts.slice(0, 2) }, "record").replay,
    { url: "day", match: false });
  assert.equal(competitionScorecard(saved, "unknown"), undefined);
  assert.equal(competitionScorecardHref("/esports/pubg-mobile/events/example?tab=matches", "record"),
    "/esports/pubg-mobile/events/example?tab=matches&match=record#match-scorecard");
});

test("live view separates future, undated, and elapsed matches without duplicating active or scored fixtures", () => {
  const view = competitionLiveView(event({
    fixtures: [
      fixture("active", "2026-12-03T11:50:00Z"),
      fixture("elapsed", "2026-12-03T10:00:00Z"),
      fixture("scored", "2026-12-03T09:00:00Z"),
      fixture("later", "2026-12-03T14:00:00Z"),
      fixture("next", "2026-12-03T13:00:00Z", { match: { number: 4, map: "Rondo" } }),
      fixture("undated", null),
      fixture("cancelled", null, { cancelled: true }),
      fixture("final", null, { stageId: "finals" }),
    ],
    brMatches: [{ id: "scored", stageId: "groups", map: "Rondo", results: [] }],
  }), "groups", "active", now);
  assert.equal(view.active.id, "active");
  assert.deepEqual(view.upcoming.map(row => row.id), ["next", "later"]);
  assert.equal(view.upcoming[0].label, "Match 4 · Rondo");
  assert.deepEqual(view.undated.map(row => row.id), ["undated"]);
  assert.deepEqual(view.pending.map(row => row.id), ["elapsed"]);
  assert.equal(view.nextStage.id, "finals");
});

test("the match center shows sourced stage leaders and keeps match scoreboard rank distinct from finishing place", () => {
  const row = (teamId, rank) => ({ teamId, rank, points: 55 - rank });
  const overall = { stageId: "groups", rows: [row("third", 3), row("first", 1), row("second", 2), row("fourth", 4)] };
  const daily = { stageId: "groups", recordedOn: "2026-12-03", rows: [row("different", 1)] };
  const view = competitionLiveView(event({
    standings: [overall, daily],
    matchStandings: [{ id: "pc", stageId: "groups", map: "Miramar", rows: [{ teamId: "leader", scoreboardRank: 1, points: 12, eliminations: 0 }] }],
  }), "groups", null, now);
  assert.equal(view.boards[0], overall);
  assert.deepEqual(view.leaders.map(row => row.teamId), ["first", "second", "third"]);
  assert.equal(view.results[0].detail, "Scoreboard leader");
  assert.equal(view.results[0].finishPoints, 0);
});

test("a points table can display a verified match winner while preserving its published rank order", () => {
  const document = event({
    fixtures:[fixture("match-12", "2026-12-03T11:00:00Z", { match:{ number:12, map:"Miramar" } })],
    matchStandings:[{id:"match-12",stageId:"groups",map:"Miramar",winnerTeamId:"winner",rows:[
      {teamId:"points-leader",scoreboardRank:1,points:24,eliminations:18},
      {teamId:"winner",scoreboardRank:2,points:18,eliminations:8},
    ]}],
  });
  const view=competitionLiveView(document,"groups",null,now);
  assert.deepEqual(view.results.map(row=>[row.label,row.detail,row.teamId,row.points]),[["Match 12 · Miramar","Match winner","winner",18]]);
  assert.deepEqual(view.pending,[]);
  assert.equal(competitionScorecard(document,"match-12").order,"score");
  assert.equal(competitionScorecard(document,"match-12").rows[0].teamId,"points-leader");
});

test("Battle Royale results show the winning team's match total and its stage-weighted finish points", () => {
  const view = competitionLiveView(event({
    stages: [{ id: "groups", scoring: { eliminationPoints: 2 } }],
    brMatches: [{ id: "scored", stageId: "groups", map: "Rondo", results: [
      { teamId: "score-leader", placement: 2, points: 24, eliminations: 8 },
      { teamId: "winner", placement: 1, points: 20, eliminations: 5 },
    ] }],
  }), "groups", null, now);
  const [result] = view.results;
  assert.equal(result.teamId, "winner");
  assert.equal(result.points, 20);
  assert.equal(result.finishPoints, 10);
});

test("team match history includes every published scorecard for the stage and keeps rank types distinct", () => {
  const result = { teamId: "team", placement: 3, eliminations: 4, points: 13 };
  const document = event({
    format: "battle-royale",
    teams: [{ id: "team" }, { id: "other" }],
    stages: [{ id: "groups", scoring: { eliminationPoints: 2 } }, { id: "finals" }],
    liveMatchResults: [],
    brMatches: [
      { id: "first", stageId: "groups", playedOn: "2026-12-02", map: "Rondo", results: [result] },
      { id: "other-only", stageId: "groups", map: "Miramar", results: [{ ...result, teamId: "other" }] },
      { id: "final", stageId: "finals", map: "Rondo", results: [result] },
    ],
    fixtures: [fixture("second", "2026-12-03T11:00:00Z")],
    matchStandings: [{ id: "second", stageId: "groups", map: "Miramar", rows: [
      { teamId: "team", scoreboardRank: 1, eliminations: 7, points: 15 },
    ] }],
  });
  const rows = competitionTeamMatches(document, "groups", "team");
  assert.deepEqual(rows.map(row => [row.match.id, row.order, row.rank, row.finishPoints, row.total]), [
    ["second", "score", 1, 7, 15],
    ["first", "placement", 3, 8, 13],
  ]);
  assert.deepEqual(competitionTeamMatches(document, "finals", "other"), []);
  assert.equal(competitionTeamMatches(document, "unknown", "team"), undefined);
  assert.equal(competitionTeamMatches(document, "groups", "unknown"), undefined);
});

test("the fallback totals use the entire published stage before the feed trims match history", () => {
  const document = event({
    format: "battle-royale",
    status: "ongoing",
    sources: [],
    brMatches: Array.from({ length: 20 }, (_, index) => ({
      id: `m-${index}`, stageId: "groups", sourceUrl: "https://example.com/results", map: "Rondo",
      playedOn: index < 2 ? "2026-12-01" : "2026-12-02",
      results: [{ teamId: "first", placement: 1, points: 6, eliminations: 2 }],
    })),
  });
  const feed = competitionLivePublication(document, new Date(now).toISOString());
  assert.equal(feed.brMatches.length, 18);
  assert.equal(feed.standings[0].scorecardsOnly, true);
  assert.equal(feed.standings[0].throughMatch, 20);
  assert.equal(feed.standings[0].rows[0].points, 120);
  assert.deepEqual(document.standings, []);
  const view = competitionLiveView(feed, "groups", null, now);
  assert.equal(view.results.filter(row => row.playedOn === "2026-12-01").length, 2);
  assert.deepEqual(competitionLiveDays(feed, "groups", view.results), [
    { date: "2026-12-01", number: 1 }, { date: "2026-12-02", number: 2 },
  ]);
});

test("the day picker preserves published day numbers and includes broadcasts without a scorecard", () => {
  const document = event({
    stages: [
      { id: "groups", schedule: { days: [{ day: 5, date: "2026-12-07" }] } },
      { id: "finals" },
    ],
    broadcasts: [
      { stageId: "groups", kind: "live", startsAt: "2026-12-05T19:00:00Z" },
      { stageId: "finals", kind: "recording", airedOn: "2026-12-08" },
      { stageId: "groups", kind: "trailer", airedOn: "2026-12-01" },
    ],
    brMatches: [{ id: "opening", stageId: "groups", map: "Rondo", playedOn: "2026-12-04", dayNumber: 1, results: [] }],
    matchStandings: [{ id: "undated", stageId: "groups", map: "Miramar", rows: [] }],
  });
  const view = competitionLiveView(document, "groups", null, now);
  assert.deepEqual(competitionLiveDays(document, "groups", view.results), [
    { date: "2026-12-04", number: 1 }, { date: "2026-12-06", number: 2 }, { date: "2026-12-07", number: 5 },
  ]);
  assert.equal(view.results.find(result => result.id === "undated").playedOn, undefined);
});

test("a Battle Royale stage exposes the overall table and the latest table for each lobby", () => {
  const overall = { stageId: "groups", rows: [] };
  const lobbyA = { stageId: "groups", lobby: "Group A", throughMatch: 3, rows: [] };
  const lobbyB = { stageId: "groups", lobby: "Group B", throughMatch: 6, rows: [] };
  const newerLobbyA = { ...lobbyA, throughMatch: 6 };
  const daily = { ...newerLobbyA, throughMatch: 2, recordedOn: "2026-12-03" };
  const view = competitionLiveView(event({
    format: "battle-royale", standings: [overall, lobbyA, lobbyB, newerLobbyA, daily],
  }), "groups", null, now);
  assert.deepEqual(view.boards, [overall, newerLobbyA, lobbyB]);
});

test("Battle Royale playback entries stay out of the schedule without hiding a match linked to its replay", () => {
  const url = "https://www.youtube.com/watch?v=abcdefghijk";
  const view = competitionLiveView(event({
    format: "battle-royale",
    broadcasts: [{ kind: "recording", url }],
    fixtures: [
      fixture("replay", "2026-12-02T10:00:00Z", { broadcastUrl: url }),
      fixture("actual-match", "2026-12-02T11:00:00Z", { broadcastUrl: url, match: { number: 1, map: "Rondo" } }),
    ],
  }), "groups", null, now);
  assert.deepEqual(view.pending.map(row => row.id), ["actual-match"]);
});

test("completed events can stay on Live Feed until completedUntil while staying completed in listings and podiums", () => {
  const sourceUrl = "https://esports.pubgmobile.com/";
  const base = {
    version: 1,
    id: "pmgc-test-event",
    game: "pubgm",
    format: "battle-royale",
    name: "PMGC Test Event",
    startsOn: "2026-12-10",
    endsOn: "2026-12-13",
    status: "completed",
    organizer: "PUBG Mobile Esports",
    venue: "Bangkok",
    prizePool: "USD 3000000",
    sources: [{ url: sourceUrl, label: "Official", checkedAt: "2026-12-13T18:00:00Z" }],
    evidence: [{ field: "status", quote: "Grand Finals concluded.", sourceUrl }],
    teams: [
      { id: "t1", name: "Team One", roster: [] },
      { id: "t2", name: "Team Two", roster: [] },
      { id: "t3", name: "Team Three", roster: [] },
    ],
    stages: [{ id: "finals", name: "Grand Finals", format: "Battle Royale", rules: [] }],
    series: [],
    brMatches: [],
    standings: [{
      stageId: "finals", throughMatch: 18, sourceUrl, rows: [
        { teamId: "t1", rank: 1, played: 18, points: 170, wins: 3, eliminations: 95 },
        { teamId: "t2", rank: 2, played: 18, points: 150, wins: 2, eliminations: 80 },
        { teamId: "t3", rank: 3, played: 18, points: 140, wins: 1, eliminations: 75 },
      ],
    }],
    podium: [
      { id: "p1", rank: 1, teamId: "t1", prizeInr: 0 },
      { id: "p2", rank: 2, teamId: "t2", prizeInr: 0 },
      { id: "p3", rank: 3, teamId: "t3", prizeInr: 0 },
    ],
    awards: [],
    coverage: "complete",
    missing: [],
    lifecycle: { stageId: "finals", editorStatus: { status: "completed", at: "2026-12-13T18:00:00Z" } },
    liveFeed: { enabled: true, showLiveBadge: true, completedUntil: "2026-12-18T23:59:59+05:30" },
  };

  assert.deepEqual(validateCompetition(base), []);
  assert.deepEqual(validateCompetition({ ...base, liveFeed: { enabled: true, showLiveBadge: false, completedUntil: null } }), []);
  assert.match(validateCompetition({ ...base, liveFeed: { enabled: true, completedUntil: "2026-12-18T23:59:59" } }).join(), /Live Feed visibility/);

  const activeWindow = competitionLifecycle(base, "2026-12-14T12:00:00Z");
  assert.equal(activeWindow.phase, "completed");
  assert.equal(activeWindow.feedVisible, true);
  assert.equal(activeWindow.matchLive, false);
  assert.equal(competitionListingCategory({ published: { ...base, lifecycle: { ...base.lifecycle, ...activeWindow } }, checkedAt: "2026-12-14T12:00:00Z" }), "past");
  assert.deepEqual(competitionCardPodium({ ...base, lifecycle: { ...base.lifecycle, ...activeWindow } }).map(row => row.teamId), ["t1", "t2", "t3"]);

  assert.equal(competitionLifecycle(base, "2026-12-19T00:00:00+05:30").feedVisible, false);
  assert.equal(competitionLifecycle({ ...base, liveFeed: { enabled: true } }, "2026-12-14T12:00:00Z").feedVisible, false);
  assert.equal(competitionLifecycle({ ...base, status: "cancelled", lifecycle: { editorStatus: { status: "cancelled", at: "2026-12-13T18:00:00Z" } } }, "2026-12-14T12:00:00Z").feedVisible, false);
});
