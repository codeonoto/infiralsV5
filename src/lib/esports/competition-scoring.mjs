const tieBreakers = ['wins', 'eliminations', 'placementPoints', 'lastMatchPlacement'];

export function validCompetitionScoring(value) {
  const whole = n => Number.isInteger(n) && n >= 0 && n <= 100;
  return value && whole(value.eliminationPoints) && Array.isArray(value.placementPoints) &&
    value.placementPoints.length >= 2 && value.placementPoints.length <= 100 && value.placementPoints.every(whole) &&
    Array.isArray(value.tieBreakers) && new Set(value.tieBreakers).size === value.tieBreakers.length &&
    value.tieBreakers.every(key => tieBreakers.includes(key)) && (value.byGroup === undefined || value.byGroup === true);
}

export function competitionScoringGroup(groups, teamIds) {
  const eligible = (groups ?? []).filter(group => teamIds.every(id => group.teamIds.includes(id)));
  return eligible.length === 1 ? eligible[0] : undefined;
}

/** @param {import('./competition').Competition} document */
export function applyCompetitionScoring(document) {
  if (document.format !== 'battle-royale') return document;
  const scoring = new Map(document.stages.filter(stage => validCompetitionScoring(stage.scoring)).map(stage => [stage.id, stage.scoring]));
  if (!scoring.size && !document.standings.some(board => board.computed)) return document;
  const totals = new Map();
  const groups = new Map(document.stages.map(stage => [stage.id,stage.groups]));
  const unassigned = new Set();
  const matches = document.brMatches.map((match, matchIndex) => {
    const config = scoring.get(match.stageId);
    if (!config) return match;
    const lobby = config.byGroup ? competitionScoringGroup(groups.get(match.stageId), match.results.map(row => row.teamId))?.name : undefined;
    if (config.byGroup && !lobby) unassigned.add(match.stageId);
    const key = JSON.stringify([match.stageId,lobby]);
    const total = totals.get(key) ?? { stageId:match.stageId, lobby, sourceUrl:match.sourceUrl, count:0, teams:new Map() };
    total.count++;
    totals.set(key,total);
    const results = match.results.map(row => {
      const placementPoints = config.placementPoints[row.placement - 1];
      const bonus = row.bonusPoints ?? 0;
      const points = placementPoints + row.eliminations * config.eliminationPoints + bonus;
      const team = total.teams.get(row.teamId) ?? { teamId: row.teamId, played: 0, wins: 0, eliminations: 0, placementPoints: 0, points: 0, bonusPoints: 0, lastMatchPlacement: 0, lastMatchNumber: -1 };
      team.played++;
      team.wins += Number(row.placement === 1);
      team.eliminations += row.eliminations;
      team.placementPoints += placementPoints;
      team.bonusPoints += bonus;
      team.points += points;
      const number = match.number ?? matchIndex + 1;
      if (number >= team.lastMatchNumber) {
        team.lastMatchNumber = number;
        team.lastMatchPlacement = row.placement;
      }
      total.teams.set(row.teamId, team);
      return { ...row, points };
    });
    return { ...match, results };
  });
  const standings = document.standings.filter(board => !board.computed);
  for (const {stageId,lobby,sourceUrl,count,teams} of totals.values()) {
    if (unassigned.has(stageId)) continue;
    const order = ['points', ...scoring.get(stageId).tieBreakers];
    const rows = [...teams.values()].sort((a, b) => {
      for (const key of order) {
        const difference = key === 'lastMatchPlacement' ? a[key] - b[key] : b[key] - a[key];
        if (difference) return difference;
      }
      return a.teamId.localeCompare(b.teamId);
    }).map(({ teamId, played, wins, eliminations, placementPoints, points, bonusPoints }, index) =>
      ({ teamId, played, wins, eliminations, placementPoints, points, ...(bonusPoints ? { bonusPoints } : {}), rank: index + 1 }));
    standings.push({ stageId, ...(lobby ? { lobby } : {}), throughMatch: count, sourceUrl, computed: true, rows });
  }
  return { ...document, brMatches: matches, standings };
}
