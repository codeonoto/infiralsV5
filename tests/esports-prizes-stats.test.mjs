import test from "node:test";
import assert from "node:assert/strict";
import { competitionInrQuote, convertedCompetitionPrize, readCompetitionPrize } from "../src/lib/esports/competition-prizes.ts";
import { sortStatRows, statMetricOptions } from "../src/lib/esports/competition-stat-filters.ts";
import { competitionPublishIssues } from "../src/lib/esports/competition-publication.mjs";

test("announced prizes convert only with a matching dated currency reference", () => {
  assert.deepEqual(readCompetitionPrize("₹12,50,000.50"), { currency: "INR", amount: 1250000.5 });
  assert.equal(readCompetitionPrize("75 lakh"), null);
  assert.deepEqual(readCompetitionPrize("₹1 crore"), { currency: "INR", amount: 10000000 });
  assert.deepEqual(readCompetitionPrize("₩141,000,000"), { currency: "KRW", amount: 141000000 });
  assert.deepEqual(readCompetitionPrize("975,000 THB"), { currency: "THB", amount: 975000 });
  assert.deepEqual(readCompetitionPrize("¥2500","JPY"), { currency: "JPY", amount: 2500 });
  const event = { prizePool: "EUR 100", prizeBreakdown: { currency: "EUR", inrReference: { currency: "EUR", rate: 100, date: "2026-12-02" } } };
  const quote = competitionInrQuote(event);
  assert.equal(convertedCompetitionPrize("EUR 100", quote), "≈ ₹10,000");
  assert.equal(convertedCompetitionPrize("USD 100", quote), null);
  assert.equal(competitionInrQuote({ prizePool: "USD 100", prizeBreakdown: { currency: "USD", inrReference: null } }), null);
});

test("an edited prize pool cannot publish payouts above the team allocation", () => {
  const event = { status: "ongoing", prizePool: "USD 100", brMatches: [], series: [], standings: [],
    prizeBreakdown: { currency: "USD", team: "USD 70", individual: "USD 30", inrReference: null,
      payouts: [{ place: 1, amount: 71 }] } };
  assert.match(competitionPublishIssues(event)[0].message, /amount available for team prizes/);
  event.prizeBreakdown.payouts[0].amount = 70;
  assert.deepEqual(competitionPublishIssues(event), []);
  event.prizeBreakdown.individual = "USD 40";
  assert.match(competitionPublishIssues(event)[0].message, /exceed the total prize pool/);
});

test("statistics sort missing readings after zero in either direction", () => {
  const rows = [
    { name: "A", metrics: { Eliminations: null } },
    { name: "B", metrics: { Eliminations: 0, Damage: null } },
    { name: "C", metrics: { Eliminations: 3 } },
  ];
  assert.deepEqual(statMetricOptions(rows), ["Eliminations"]);
  assert.deepEqual(sortStatRows(rows, "Eliminations", "desc").map(row => row.name), ["C", "B", "A"]);
  assert.deepEqual(sortStatRows(rows, "Eliminations", "asc").map(row => row.name), ["B", "C", "A"]);
});
