import type { BmsdAdminOverrides, BmsdCheckpoint, BmsdMatch, BmsdPastDay } from "./types";

export function getPreviousBgmiDays(data: BmsdCheckpoint): BmsdPastDay[] {
  return data.pastDays.filter(day => day.day < data.day).sort((a, b) => b.day - a.day);
}

export function projectBgmiPastDay(data: BmsdCheckpoint, day: BmsdPastDay): BmsdCheckpoint {
  const completedMatches = Math.max(0, ...day.matches.filter(match => (match.status === "Completed" || match.resultRecorded)).map(match => match.number));
  return { ...data, id: day.id, day: day.day, date: day.date, completedMatches,teams:day.standings?.teams??[],standingsAfter:day.standings?.after??0,standingsDay:day.day,standingsDate:day.date,verifiedOn:undefined,smashRule:{...data.smashRule,championTeamId:data.smashRule?.decidedAfterMatch!==undefined&&data.smashRule.decidedAfterMatch<=(day.standings?.after??0)?data.smashRule.championTeamId:undefined}, broadcasts: day.broadcasts, matches: day.matches, pastDays: [], sources: day.sources };
}

function overlay<T extends object>(base: T, patch: object): T {
  return { ...base, ...Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) };
}

function mergeRows<T extends { id: string }>(rows: T[], patches: ({ id: string } & Partial<Omit<T, "id">>)[] = []): T[] {
  const ids = new Set(rows.map(row => row.id));
  if (ids.size !== rows.length || rows.some(row => !row.id)) throw new Error("Invalid feed identity");
  if (new Set(patches.map(row => row.id)).size !== patches.length || patches.some(row => !ids.has(row.id))) throw new Error("Unknown or duplicate admin override identity");
  return rows.map(row => overlay(row, patches.find(patch => patch.id === row.id) ?? {}));
}

function resolveMatchRows(rows: BmsdMatch[], patches: BmsdAdminOverrides["matches"] = []): BmsdMatch[] {
  return mergeRows(rows, patches).map((row): BmsdMatch => {
    const patch = patches?.find(item => item.id === row.id);
    if (row.status !== "Completed") {
      const { winnerId, points, finishPoints, positionPoints, bonusPoints, ...pending } = row;
      void winnerId; void points; void finishPoints; void positionPoints; void bonusPoints;
      return pending;
    }
    const points = patch?.points === undefined && (patch?.finishPoints !== undefined || patch?.positionPoints !== undefined || patch?.bonusPoints !== undefined) ? row.finishPoints + row.positionPoints + (row.bonusPoints??0) : row.points;
    return { ...row, points };
  }).sort((a, b) => a.number - b.number);
}

/** Provider adapters and saved admin fields meet here; the UI receives only this resolved shape. */
export function resolveBgmiFeed(base: BmsdCheckpoint, admin: BmsdAdminOverrides = {}): BmsdCheckpoint {
  const teams = mergeRows(base.teams, admin.teams).map(team => {
    const patch = admin.teams?.find(item => item.id === team.id);
    const points = patch?.points === undefined && (patch?.placement !== undefined || patch?.eliminations !== undefined || patch?.bonusPoints !== undefined) ? team.placement + team.eliminations + (team.bonusPoints??0) : team.points;
    return { ...team, points };
  }).sort((a, b) => a.rank - b.rank);
  const broadcasts = mergeRows(base.broadcasts, admin.broadcasts);
  const pastDays = mergeRows(base.pastDays, admin.pastDays?.map(patch => {
    const { matches, broadcasts, ...metadata } = patch;
    void matches; void broadcasts;
    return metadata;
  })).map(day => {
    const patch = admin.pastDays?.find(item => item.id === day.id);
    return { ...day, matches: resolveMatchRows(day.matches, patch?.matches), broadcasts: mergeRows(day.broadcasts, patch?.broadcasts) };
  });
  const matches = resolveMatchRows(base.matches, admin.matches);
  const completedBeforeDay = base.completedMatches - base.matches.filter(match => (match.status === "Completed" || match.resultRecorded)).length;
  const completedMatches = admin.event?.completedMatches ?? completedBeforeDay + matches.filter(match => (match.status === "Completed" || match.resultRecorded)).length;
  const qualificationStages = mergeRows(base.qualificationStages, admin.qualificationStages);
  const smashRule = { ...overlay(base.smashRule, admin.smashRule ?? {}), finalMatch: admin.smashRule?.finalMatch ?? admin.event?.stageMatchCount ?? base.smashRule.finalMatch };
  const result = { ...overlay(base, admin.event ?? {}), completedMatches, teams, broadcasts, matches, pastDays, qualificationStages, smashRule };
  const validCount = (value: number) => Number.isInteger(value) && value >= 0;
  if ((!Number.isInteger(smashRule.enabledFromDay) || smashRule.enabledFromDay < 1 || !validCount(smashRule.thresholdAfterMatch) || !validCount(smashRule.thresholdOffset) || !Number.isInteger(smashRule.finalMatch) || smashRule.finalMatch < 1 || smashRule.thresholdAfterMatch >= smashRule.finalMatch || smashRule.finalMatch !== result.stageMatchCount || (smashRule.threshold !== undefined && !validCount(smashRule.threshold)))) throw new Error("Invalid Smash rule fields");
  for (const stage of qualificationStages) {
    if (!stage.title.trim() || !stage.description.trim() || !Number.isInteger(stage.entrants) || stage.entrants < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(stage.startsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(stage.endsOn) || !Number.isFinite(Date.parse(stage.startsOn)) || !Number.isFinite(Date.parse(stage.endsOn)) || stage.startsOn > stage.endsOn || new Date(stage.startsOn).toISOString().slice(0,10) !== stage.startsOn || new Date(stage.endsOn).toISOString().slice(0,10) !== stage.endsOn) throw new Error("Invalid qualification stage");
    if (stage.advances.some(edge => !validCount(edge.count) || edge.count < 1 || !edge.label.trim() || (edge.targetId !== null && !qualificationStages.some(target => target.id === edge.targetId && target.startsOn > stage.endsOn))) || (stage.advances.length && stage.advances.reduce((total, edge) => total + edge.count, 0) !== stage.entrants)) throw new Error("Invalid qualification route");
  }
  for (const team of teams) if (team.qualificationPath?.some((id,index,path) => !qualificationStages.some(stage => stage.id === id && (index === 0 || qualificationStages.find(previous => previous.id === path[index-1])?.advances.some(edge => edge.targetId === id))))) throw new Error("Invalid team qualification path");
  if (![result.event, result.fullName, result.stage, result.venue].every(value => value.trim()) || !Number.isInteger(result.stageMatchCount) || result.stageMatchCount < 1 || !validCount(result.completedMatches) || result.completedMatches > result.stageMatchCount) throw new Error("Invalid event fields");
  if (new Set(matches.map(match => match.number)).size !== matches.length || new Set(matches.map(match => match.dayMatchNumber)).size !== matches.length) throw new Error("Duplicate match number");
  for (const date of [result.date, result.stageStartsOn, result.stageEndsOn, result.standingsDate, ...pastDays.map(day => day.date)]) if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) throw new Error("Invalid event date");
  if (result.stageStartsOn > result.stageEndsOn) throw new Error("Invalid stage date order");
  if (!Number.isInteger(result.standingsDay) || result.standingsDay < 1 || !validCount(result.standingsAfter) || result.standingsAfter > result.completedMatches) throw new Error("Invalid standings snapshot");
  if (new Set(teams.map(team => team.rank)).size !== teams.length || teams.some(team => !Number.isInteger(team.rank) || team.rank < 1)) throw new Error("Invalid standings rank");
  if (teams.some(team => !team.team.trim() || !team.code.trim() || !team.logoSrc.trim())) throw new Error("Invalid team fields");
  if (teams.some(team=>team.roster && (new Set(team.roster.map(player=>player.id)).size!==team.roster.length || team.roster.some(player=>!player.id || !player.name.trim() || !player.role.trim() || typeof player.isIgl!=="boolean" || typeof player.isStaff!=="boolean")))) throw new Error("Invalid event roster");
  if (teams.some(team => ![team.played, team.wins, team.placement, team.eliminations, team.points, team.bonusPoints??0].every(validCount) || team.points !== team.placement + team.eliminations + (team.bonusPoints??0) || team.wins > team.played)) throw new Error("Invalid standings scores");
  for (const match of matches) {
    if (!["Completed", "Next", "Upcoming", "Live", "Pending"].includes(match.status) || !validCount(match.number) || match.number < 1 || !validCount(match.dayMatchNumber) || match.dayMatchNumber < 1 || !match.map.trim()) throw new Error("Invalid match fields");
    if (match.status === "Completed" && (!teams.some(team => team.id === match.winnerId) || ![match.points, match.finishPoints, match.positionPoints,match.bonusPoints??0].every(validCount) || match.points !== match.finishPoints + match.positionPoints + (match.bonusPoints??0))) throw new Error("Invalid match winner or score split");
  }
  const invalidBroadcast = (item: typeof broadcasts[number]) => item.provider !== "youtube" || !["live", "recording"].includes(item.kind) || !/^[A-Za-z0-9_-]{11}$/.test(item.videoId) || !item.language.trim() || !item.title.trim() || !item.channelName.trim();
  if (broadcasts.some(invalidBroadcast)) throw new Error("Invalid broadcast fields");
  if (new Set(pastDays.map(day => day.day)).size !== pastDays.length) throw new Error("Duplicate previous day");
  for (const day of pastDays) {
    if (!Number.isInteger(day.day) || day.day < 1 || day.broadcasts.some(item => invalidBroadcast(item) || item.kind !== "recording")) throw new Error("Invalid previous day fields");
    if (new Set(day.matches.map(match => match.number)).size !== day.matches.length || new Set(day.matches.map(match => match.dayMatchNumber)).size !== day.matches.length) throw new Error("Duplicate historical match number");
    for (const match of day.matches) {
      if (!((match.status === "Pending" && match.resultRecorded) || match.status === "Completed") || !validCount(match.number) || match.number < 1 || !validCount(match.dayMatchNumber) || match.dayMatchNumber < 1 || !match.map.trim() || (match.status === "Completed" && (!teams.some(team => team.id === match.winnerId) || ![match.points, match.finishPoints, match.positionPoints,match.bonusPoints??0].every(validCount) || match.points !== match.finishPoints + match.positionPoints + (match.bonusPoints??0)))) throw new Error("Invalid previous day match result");
    }
  }
  result.pastDays = getPreviousBgmiDays(result);
  return result;
}
