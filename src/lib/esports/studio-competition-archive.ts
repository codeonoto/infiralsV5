import { createHash } from "node:crypto";
import type { Competition, CompetitionStage } from "./competition";
import { formatPrize } from "./prize-currency";
import { esportsHref } from "./section-navigation";
import { studioMatchDay } from "./studio-day-schedule";
import { projectStudioEvent, seedStudioDocument, studioStandings, type StudioDocument } from "./studio-model";
import { esportsIsoDay } from "./date-time";
import type { CompletedEsportsEvent } from "./types";
import { eventSmashResult } from "./event-podium";

const tieBreakers = { wins: "wins", eliminations: "eliminations", placement: "placementPoints", "last-match-placement": "lastMatchPlacement" } as const;

/** Projects a native Studio snapshot into the shared model without guessing published facts. */
export function competitionFromStudioArchive(document: StudioDocument, recordedAt: string): Competition {
  const original = document.event;
  if (!original.archive) throw Error("The Studio archive is missing.");
  const projected = projectStudioEvent(document, recordedAt, Date.parse(recordedAt));
  const archive = projected.archive!;
  const sourceUrl = `https://infirals.in${esportsHref(original.game, `events/${original.id}`)}`;
  const sources = new Map<string, Competition["sources"][number]>();
  function addSource(url: string, label: string, checkedAt = recordedAt) {
    if (!sources.has(url)) sources.set(url, { url, label, checkedAt });
  }
  addSource(sourceUrl, "INFIRALS Studio archive");
  if (document.playerStatistics) addSource(document.playerStatistics.sourceUrl, "Published player totals", document.playerStatistics.checkedAt);
  for (const source of [...archive.sources, ...original.checkpoint.sources]) addSource(source.url, source.label);
  if (document.sourceUrl) addSource(document.sourceUrl, "Studio source");

  const placementPoints = Array.from({ length: Math.max(0, ...Object.keys(archive.placementPoints).map(Number)) }, (_, index) => archive.placementPoints[String(index + 1)] ?? 0);
  const scoring: CompetitionStage["scoring"] = placementPoints.length >= 2 ? {
    placementPoints, eliminationPoints: 1, tieBreakers: (document.tieBreakers ?? ["wins", "eliminations"]).map(key => tieBreakers[key]),
  } : undefined;
  const stages: CompetitionStage[] = archive.stages.map(stage => ({ id: stage.id, name: stage.name, format: archive.mode,
    rules: stage.rules.map(rule => [rule.group, rule.rank, rule.destination].filter(Boolean).join(" · ")),
    groups: stage.groups, ...(scoring && !stage.baseline && !stage.smash ? { scoring } : {}),
  }));
  const nativeMatches = new Map(document.matches.map(match => [match.id, match]));
  const brMatches = archive.matches.map(match => ({ id: match.id, stageId: match.stageId, number: match.number, map: match.map,
    startsAt: match.timeKnown === false ? null : match.startsAt, playedOn: match.startsAt.slice(0, 10), expectedTeams: match.results.length, sourceUrl,
    dayNumber: nativeMatches.get(match.id)?.day,
    results: match.results.map(row => ({ teamId: row.teamId, placement: row.rank, eliminations: row.finish, points: row.total,
      ...(row.bonus ? { bonusPoints: row.bonus } : {}) })),
  }));
  const standings = archive.stages.flatMap(stage => {
    const matches = brMatches.filter(match => match.stageId === stage.id && (!stage.baseline || match.number > stage.baseline.throughMatch));
    if (!matches.length && !stage.baseline) return [];
    const rows = stage.name === projected.checkpoint.stage ? projected.checkpoint.teams : studioStandings(document, stage.id);
    const last = [...matches].sort((a, b) => a.playedOn.localeCompare(b.playedOn) || a.number - b.number).at(-1);
    return [{ stageId: stage.id, throughMatch: (stage.baseline?.throughMatch ?? 0) + matches.length, sourceUrl,
      recordedOn: last?.playedOn, dayNumber: last?.dayNumber,
      rows: rows.map(row => ({ teamId: row.id, rank: row.rank, played: row.played, points: row.points, wins: row.wins,
        eliminations: row.eliminations, placementPoints: row.placement ?? null, ...(row.bonusPoints ? { bonusPoints: row.bonusPoints } : {}) })),
    }];
  });
  const statistics: NonNullable<Competition["statistics"]> = (archive.playerTotals?.rows ?? []).map(row => ({
    id: row.id, teamId: row.teamId, playerId: row.id, stageId: archive.playerTotals!.stageId, matchId: null,
    sourceUrl: document.playerStatistics?.totals.stageId === archive.playerTotals!.stageId ? document.playerStatistics.sourceUrl : sourceUrl,
    metrics: { matches: row.played, eliminations: row.finish, mostEliminations: row.max ?? null, zeroEliminationMatches: row.zero ?? null,
      fivePlusEliminationMatches: row.fivePlus ?? null, damage: row.damage, knocks: row.knocks, assists: row.assists },
  }));
  for (const match of document.matches.filter(row => row.status === "completed")) for (const row of match.playerResults ?? []) {
    statistics.push({ id: createHash("sha256").update(JSON.stringify([match.id, row.teamId, row.playerId])).digest("hex"),
      teamId: row.teamId, playerId: row.playerId, stageId: match.stageId, matchId: match.id, sourceUrl,
      metrics: { eliminations: row.eliminations, damage: row.damage, knocks: row.knocks, assists: row.assists },
    });
  }
  const awards = original.awards.map(({ title, playerName, teamId, photoSrc, description, ...presentation }) => {
    const player = archive.teams.find(team => team.id === teamId)?.roster.find(row => row.name.toLowerCase() === playerName.toLowerCase());
    return { title, recipient: playerName, recipientTeamId: teamId, recipientPlayerId: player?.id, photoSrc, description: description.trim() || undefined, presentation, sourceUrl };
  });
  const payouts = [...original.archive.teamPrizes.filter(row => !original.podium.some(place => place.rank === row.rank)), ...original.podium]
    .map(row => ({ place: row.rank, teamId: row.teamId, amount: row.prizeInr })).sort((a, b) => a.place - b.place);
  const knownMatchIds = new Set(brMatches.map(match => match.id));
  const fixtures = document.matches.filter(match => !knownMatchIds.has(match.id) && match.status === "upcoming").map(match => ({
    id: match.id, stageId: match.stageId, label: `Day ${studioMatchDay(document, match)} · Match ${match.number} · ${match.map}`,
    startsAt: null, sourceUrl,
  }));

  return {
    version: 1, id: original.id, legacyId: original.id, game: original.game, format: "battle-royale", name: original.name,
    startsOn: original.startsOn, endsOn: original.endsOn, status: document.status, showTeamFlags:original.showTeamFlags,
    smashChampionTeamId: document.status === "completed" ? eventSmashResult(projected)?.championTeamId : undefined,
    organizer: (original.organizers ?? archive.organizers).join(", ") || null, venue: original.checkpoint.venue || null,
    prizePool: original.prizePool || null, overview: original.coverageNote || undefined,
    prizeBreakdown: { team: original.teamPrizePoolInr ? formatPrize(original.teamPrizePoolInr, original.prizeCurrency) : null,
      individual: original.awardPrizePoolInr ? formatPrize(original.awardPrizePoolInr, original.prizeCurrency) : null,
      currency: original.prizeCurrency ?? "INR", payouts },
    podium: original.podium.map(place => ({ ...place, editorArtwork: document.artwork?.[`podium-${place.rank}`] })),
    awards, teams: archive.teams.map(team => ({ id: team.id, name: team.name, code: team.code || undefined, countryCode: team.countryCode, logoBackground: team.logoBackground, roster: team.roster })),
    stages, brMatches, standings, fixtures, series: [], statistics, metricOrder: { player: Object.keys(statistics[0]?.metrics ?? {}), team: [] },
    articleLinks: original.articleLinks, liveUntil: document.liveUntil,
    liveFeed: document.liveFeed && { enabled: document.liveFeed.enabled, showLiveBadge: document.liveFeed.showLiveBadge },
    lifecycle: { stageId: projected.checkpoint.provider?.stageId },
    broadcasts: [...original.checkpoint.broadcasts.map(row => ({ id: row.id, title: row.title, kind: row.kind,
      url: `https://www.youtube.com/watch?v=${encodeURIComponent(row.videoId)}`, sourceUrl, stageId: row.stageId, language: row.language,
      channelName: row.channelName || undefined, airedOn: row.date })), ...(original.trailers ?? []).map(row => ({ id: row.id, title: row.title, kind: row.kind,
      url: `https://www.youtube.com/watch?v=${encodeURIComponent(row.videoId)}`, sourceUrl, language: row.language, channelName: row.channelName || undefined }))],
    media: { logoSrc: original.logoSrc || undefined, bannerSrc: original.bannerSrc || undefined, bannerCredit: original.bannerCredit || undefined,
      logoVariants: original.logoVariants, teamLogos: Object.fromEntries(archive.teams.filter(team => team.logoSrc).map(team => [team.id, team.logoSrc])) },
    sources: [...sources.values()], evidence: [{ field: "Native Studio revision", quote: recordedAt, sourceUrl }],
    coverage: brMatches.length || standings.length ? "partial" : "calendar", missing: [],
  };
}

/** Catalog results are already public. Use their recorded totals and ranks as the baseline. */
export function competitionFromPublicCatalog(event: CompletedEsportsEvent, recordedAt: string): Competition {
  const archive = event.archive;
  if (!archive) throw Error("The catalog record has no competition archive.");
  const seeded = seedStudioDocument(event);
  if (archive.playerTotals) seeded.playerStatistics = { sourceUrl: seeded.sourceUrl || `https://infirals.in${esportsHref(event.game, `events/${event.id}`)}`,
    checkedAt: recordedAt, totals: archive.playerTotals };
  const draft = competitionFromStudioArchive(seeded, recordedAt);
  const sourceUrl = draft.sources[0].url;
  draft.championRush = event.championRush;
  draft.smashChampionTeamId = eventSmashResult(event)?.championTeamId;
  draft.evidence = [{ field: "Published catalog snapshot", quote: recordedAt, sourceUrl }];
  draft.brMatches = archive.matches.map(match => {
    const stage = archive.stages.find(row => row.id === match.stageId);
    const playedOn = esportsIsoDay(match.startsAt);
    return { id: match.id, stageId: match.stageId, number: match.number, map: match.map,
      startsAt: match.timeKnown === false ? null : match.startsAt, playedOn: playedOn || undefined,
      dayNumber: stage?.days?.find(day => day.date === playedOn)?.day, expectedTeams: match.results.length, sourceUrl,
      results: match.results.map(row => ({ teamId: row.teamId, placement: row.rank, eliminations: row.finish, points: row.total,
        ...(row.bonus ? { bonusPoints: row.bonus } : {}) })),
    };
  });

  const roster = new Set(draft.teams.map(team => team.id));
  const stageIds = new Set(draft.stages.map(stage => stage.id));
  draft.stages = draft.stages.map(stage => {
    const original = archive.stages.find(row => row.id === stage.id)!;
    const schedule = { startsOn: original.startsOn, endsOn: original.endsOn, days: original.days };
    const advancement = original.advancement?.filter(edge => stageIds.has(edge.targetStageId)).map(edge => ({
      targetStageId: edge.targetStageId, label: edge.label, places: edge.places, teamIds: edge.teamIds.filter(id => roster.has(id)),
    }));
    const fits = stage.scoring && draft.brMatches.filter(match => match.stageId === stage.id).every(match => match.results.every(row =>
      row.points === stage.scoring!.placementPoints[row.placement - 1] + row.eliminations + (row.bonusPoints ?? 0)));
    // A table can have author-confirmed totals without enough scoring rules to recalculate them.
    return { ...stage, schedule, advancement, scoring: fits && !event.championRush ? stage.scoring : undefined };
  });

  const stageId = draft.lifecycle?.stageId;
  if (stageId && event.checkpoint.teams.length) {
    const snapshot = event.checkpoint;
    draft.standings = [...draft.standings.filter(board => board.stageId !== stageId), {
      stageId, sourceUrl, throughMatch: snapshot.standingsAfter > 0 ? snapshot.standingsAfter : null,
      recordedOn: snapshot.standingsDate, dayNumber: snapshot.standingsDay,
      rows: snapshot.teams.map(row => ({ teamId: row.id, rank: row.rank, points: row.points, played: row.played,
        wins: row.wins, eliminations: row.eliminations, placementPoints: row.placement, bonusPoints: row.bonusPoints })),
    }];
  }
  if (archive.playerTotals) {
    const stageId = archive.playerTotals.stageId;
    const stageTotals = archive.playerTotals.rows.map(row => ({ id: row.id, teamId: row.teamId, playerId: row.id, stageId, matchId: null, sourceUrl,
      metrics: { matches: row.played, eliminations: row.finish, mostEliminations: row.max ?? null, zeroEliminationMatches: row.zero ?? null,
        fivePlusEliminationMatches: row.fivePlus ?? null, damage: row.damage, knocks: row.knocks, assists: row.assists },
    }));
    draft.statistics = [...(draft.statistics ?? []).filter(row => row.matchId !== null || row.stageId !== stageId), ...stageTotals];
    if (draft.metricOrder) draft.metricOrder.player = [...new Set([...Object.keys(stageTotals[0]?.metrics ?? {}), ...draft.metricOrder.player])];
  }
  if (draft.brMatches.length || draft.standings.length) draft.coverage = "partial";
  return draft;
}
