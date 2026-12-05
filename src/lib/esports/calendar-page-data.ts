import "server-only";
import { cache } from "react";
import { publishedCompetition, publishedCompetitions } from "./automation-server";
import { competitionListingCategory } from "./competition-listing";
import { esportsMatchCalendar } from "./match-calendar";
import { esportsPageData } from "./page-data";
import type { GameId } from "./types";

export const esportsCalendarPageData = cache(async (game?: GameId) => {
  const asOf = Date.now();
  const [{ data }, summaries] = await Promise.all([
    esportsPageData({ designPreview: true, game, view: "calendar" }),
    publishedCompetitions(game),
  ]);
  const upcoming = summaries.filter(record =>
    !record.published.supersededBy && competitionListingCategory(record) !== "past");
  const records = await Promise.all(upcoming.map(async record =>
    await publishedCompetition(record.id, record.game) ?? record));
  return { entries: esportsMatchCalendar(records, data.scheduledEvents ?? [], asOf), asOf };
});
