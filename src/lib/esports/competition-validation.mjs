import { competitionScoringGroup, validCompetitionScoring } from './competition-scoring.mjs';

export const gameProfiles = {
  bgmi: { name: 'BGMI', format: 'battle-royale', hosts: ['kraftonindiaesports.com', 'krafton.in', 'skyesports.in', 'nodwingaming.com', 'esportsamaze.com'] },
  pubgm: { name: 'PUBG Mobile', format: 'battle-royale', hosts: ['esports.pubgmobile.com', 'pubgmobile.com'] },
  ffmax: { name: 'Free Fire', format: 'battle-royale', hosts: ['ffesports.com', 'ff.garena.com', 'ff.garena.co.id', 'garena.com'] },
  pubg: { name: 'PUBG PC', format: 'battle-royale', hosts: ['pubgesports.com', 'pubgesports.in', 'pubg.com'] },
  valorant: { name: 'VALORANT', format: 'tactical', hosts: ['valorantesports.com', 'playvalorant.com', 'riotgames.com'] },
  cs2: { name: 'Counter-Strike 2', format: 'tactical', hosts: ['pro.eslgaming.com', 'eslfaceitgroup.com', 'blast.tv', 'pgl.gg', 'starladder.com', 'hltv.org'] },
  codm: { name: 'Call of Duty Mobile', format: 'codm', hosts: ['callofduty.com', 'activision.com'] },
};
const databasePaths = { bgmi: '/pubgmobile/', pubgm: '/pubgmobile/', ffmax: '/freefire/', pubg: '/pubg/', valorant: '/valorant/', cs2: '/counterstrike/', codm: '/callofduty/' };

export const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
export const text = (value, max = 300) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
export const integer = (value, min = 0, max = 1000000) => Number.isInteger(value) && value >= min && value <= max;
export const validStandingsBadgeColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

export function standingsDisplayIssues(display) {
  if (display === undefined) return [];
  if (!display || !['divisions','badges','none'].includes(display.mode)) return ['Choose how to display Points Table outcomes.'];
  const { divisions, smash } = display;
  if (divisions !== undefined) {
    if (!Array.isArray(divisions) || divisions.length > 32 || divisions.some(row => !row || !integer(row.fromRank,1,200) ||
      !integer(row.toRank,row.fromRank,200) || !text(row.label,100) || row.color !== undefined && !validStandingsBadgeColor(row.color)))
      return ['Enter valid rank ranges, labels and colors for Points Table divisions.'];
    const sorted = [...divisions].sort((a,b) => a.fromRank-b.fromRank);
    if (sorted.some((row,index) => index > 0 && row.fromRank <= sorted[index-1].toRank)) return ['Points Table divisions cannot overlap.'];
  }
  if (smash !== undefined && (!smash || !integer(smash.points,1,100000) || !text(smash.label,100) ||
    smash.color !== undefined && !validStandingsBadgeColor(smash.color))) return ['Enter a valid Smash Point target and divider message.'];
  return [];
}

/** @param {Pick<import('./competition').CompetitionSeries, 'bestOf' | 'allowDraw' | 'mapAdvantage' | 'score' | 'status' | 'maps' | 'teamIds'>} series */
export function competitionSeriesScoreIssues(series) {
  const { bestOf, status, score, maps, teamIds } = series;
  const needed = bestOf === null ? 9 : Math.floor(bestOf / 2) + 1;
  const advantage = series.mapAdvantage ?? [0, 0];
  if (!Array.isArray(advantage) || advantage.length !== 2 || advantage.some(n => !integer(n, 0, needed - 1)) || advantage.every(n => n > 0))
    return ['Choose a valid starting map advantage for one team.'];
  if (series.allowDraw !== undefined && typeof series.allowDraw !== 'boolean') return ['Choose whether the series can end in a draw.'];
  if (series.allowDraw && (bestOf === null || bestOf % 2 !== 0)) return ['Allowing a draw requires an even Best of.'];
  if (bestOf === null && advantage.some(Boolean)) return ['Confirm Best of before adding a starting map advantage.'];
  const issues = [];
  const draw = series.allowDraw === true && bestOf !== null && score[0] !== null && score[0] === score[1] && score[0] * 2 === bestOf;
  const invalidScore = score.some((n, i) => n !== null && !integer(n, advantage[i], needed));
  if (status === 'completed' && (invalidScore || score.includes(null) || !draw && score.filter(n => n === needed).length !== 1))
    issues.push('Completed series need a valid winning score or a confirmed draw.');
  else if (invalidScore) issues.push('Enter a valid series score for this format and starting advantage.');
  if (bestOf !== null && maps.length + advantage[0] + advantage[1] > bestOf) issues.push('The recorded maps and starting advantage exceed Best of.');
  if (maps.length && status === 'completed' && teamIds.some((teamId, i) => maps.filter(map =>
    (map.status ?? (map.winnerId ? 'completed' : 'scheduled')) === 'completed' && map.winnerId === teamId).length + advantage[i] !== score[i]))
    issues.push('Map wins and starting advantage must agree with the final series score.');
  return issues;
}

export function allowedSource(url, game) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port && u.port !== '443' || !gameProfiles[game]) return false;
    if (/^(dev|staging|test|preview|localhost)\./i.test(u.hostname)) return false;
    if (u.hostname === 'infirals.in') {
      const slugs = { bgmi: 'bgmi', pubgm: 'pubg-mobile', ffmax: 'free-fire-max', pubg: 'pubg-pc', valorant: 'valorant', cs2: 'cs2', codm: 'call-of-duty-mobile' };
      return u.pathname.startsWith(`/esports/${slugs[game]}/`);
    }
    if (u.hostname === 'liquipedia.net') return u.pathname.toLowerCase().startsWith(databasePaths[game]);
    if (game === 'bgmi' && u.hostname === 'www.16score.com') return /^\/bgmi-series\/[a-z0-9-]+\/teams\/[a-z0-9-]+\/players\/[a-z0-9-]+\/?$/.test(u.pathname) && u.search === '?tab=matches';
    if (game === 'bgmi' && u.hostname === 'technosports.co.in') return /^\/[a-z0-9-]+\/?$/.test(u.pathname) && !u.search;
    if (game === 'pubgm' && u.hostname === 'press.levelinfinite.com') return /^\/en(?:-US|-GB)?\/2026-PUBG-MOBILE-GLOBAL-CHAMPIONSHIP-FORMAT-AND-DETAILS-REVEALED(?:[-A-Z]*)\/?$/i.test(u.pathname);
    if (game === 'pubg' && u.hostname === 'esportsamaze.com') return /^\/pubg\/tournaments\/pubg-india-challenge-2026(?:\/format)?\/?$/.test(u.pathname);
    if (game === 'pubg' && u.hostname === 'www.talkesport.com') return u.pathname === '/news/pubg/pubg-india-challenge-2026-registration-schedule/';
    if (game === 'valorant' && u.hostname === 'www.vlr.gg' || game === 'valorant' && u.hostname === 'vlr.gg') return true;
    if (game === 'codm' && ['playmobile.gg', 'www.playmobile.gg'].includes(u.hostname)) return true;
    return gameProfiles[game].hosts.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch { return false; }
}
export function canonicalSource(url) {
  const u = new URL(url); u.hash = ''; for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) u.searchParams.delete(key);
  return u.href.replace(/\/$/, '');
}

/** @param {unknown} d
 *  @param {{ historicalSources?: import('./competition').CompetitionSource[] }} [options] */
export function validateCompetition(d, { historicalSources = [] } = {}) {
  try { return validateDocument(d, historicalSources); } catch { return ['Check event data collections and row fields.']; }
}
function validateDocument(d, historicalSources) {
  const errors = [];
  if (!d || d.version !== 1 || !gameProfiles[d.game] || !/^[a-z0-9-]{3,100}$/.test(d.id ?? '') || d.format !== gameProfiles[d.game].format || !text(d.name, 180)) return ['Invalid event identity or game format.'];
  if ((d.region !== undefined && !text(d.region, 80)) || (d.tier !== undefined && !text(d.tier, 60))) return ['Check the event region and tier.'];
  if (d.season !== undefined && !text(d.season, 80)) return ['Check the event season label.'];
  if (d.startsOn !== null && !date(d.startsOn) || d.endsOn !== null && !date(d.endsOn) || d.startsOn && d.endsOn && d.endsOn < d.startsOn || d.startsOn === null && !integer(d.year, 2000, 9999)) errors.push('Provide valid event dates.');
  if (!['unverified', 'upcoming', 'ongoing', 'completed', 'cancelled'].includes(d.status) || !['calendar', 'partial', 'complete'].includes(d.coverage)) errors.push('Choose an event status and coverage level.');
  for (const key of ['organizer', 'venue', 'prizePool']) if (d[key] !== null && !text(d[key])) errors.push(`Invalid ${key}.`);
  for (const key of ['teams', 'stages', 'series', 'brMatches', 'standings', 'awards', 'missing', 'sources', 'evidence']) if (!Array.isArray(d[key]) || d[key].length > 2000) errors.push(`Invalid ${key} collection.`);
  for (const key of ['fixtures', 'statistics', 'teamStatistics', 'matchStandings']) if (d[key] !== undefined && (!Array.isArray(d[key]) || d[key].length > (key === 'statistics' ? 50000 : 5000))) errors.push(`Invalid ${key} collection.`);
  if (errors.length) return errors;
  if (d.missing.some(v => !text(v)) || d.coverage === 'complete' && d.missing.length) errors.push('Complete coverage cannot contain missing data.');
  if(d.lifecycle?.sourceState && (!['upcoming','ongoing','completed','cancelled'].includes(d.lifecycle.sourceState) || !d.sources.some(s=>s.url===d.lifecycle.sourceUrl && !s.retired) || !Number.isFinite(Date.parse(d.lifecycle.observedAt)))) errors.push('Check the source-backed event lifecycle.');
  if (d.lifecycle?.editorStatus && (d.lifecycle.editorStatus.status !== d.status ||
    !Number.isFinite(Date.parse(d.lifecycle.editorStatus.at)) || !/(Z|[+-]\d\d:\d\d)$/.test(d.lifecycle.editorStatus.at)))
    errors.push('Check the event status and when it was updated.');
  const control = d.lifecycle?.matchControl;
  if (control && (!['live', 'break', 'result-pending'].includes(control.state) ||
      !Number.isFinite(Date.parse(control.at)) || !/(Z|[+-]\d\d:\d\d)$/.test(control.at) ||
      ![...d.series, ...d.brMatches, ...(d.fixtures ?? []).filter(fixture => !fixture.cancelled)]
        .some(match => match.id === control.id))) errors.push('Choose a scheduled or recorded match for Live Feed.');
  const validFeedTime = value => typeof value === 'string' && /(Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
  if (d.liveFeed !== undefined && (typeof d.liveFeed?.enabled !== 'boolean' ||
      (d.liveFeed.showLiveBadge !== undefined && typeof d.liveFeed.showLiveBadge !== 'boolean') ||
      (d.liveFeed.completedUntil != null && !validFeedTime(d.liveFeed.completedUntil)))) errors.push('Check Live Feed visibility.');
  if (d.articleLinks !== undefined && (!Array.isArray(d.articleLinks) || d.articleLinks.length > 25 ||
      new Set(d.articleLinks.map(link => link.id)).size !== d.articleLinks.length ||
      d.articleLinks.some(link => !text(link.id, 150) || (link.verifiedOn !== null && !date(link.verifiedOn))))) errors.push('Choose distinct articles with valid verification dates.');
  const asset=value=>typeof value==='string'&&value.startsWith('/')&&!value.startsWith('//')&&!/[\\\u0000-\u001f]/.test(value);
  if (d.overview !== undefined && !text(d.overview, 1500)) errors.push('Use a short public event description.');
  if (d.championRush !== undefined && (!d.championRush || typeof d.championRush.headstart !== 'boolean' ||
    d.championRush.threshold !== null && !integer(d.championRush.threshold, 1))) errors.push('Check Champion Rush scoring.');
  if (d.prizeBreakdown !== undefined && (!d.prizeBreakdown || ['team', 'individual'].some(key => d.prizeBreakdown[key] !== null && !text(d.prizeBreakdown[key], 120)))) errors.push('Check the team and individual prize amounts.');
  const inr = d.prizeBreakdown?.inrReference;
  if (inr != null && (!/^[A-Z]{3}$/.test(inr.currency) || inr.currency === 'INR' || inr.currency !== d.prizeBreakdown.currency ||
    typeof inr.rate !== 'number' || !Number.isFinite(inr.rate) || inr.rate <= 0 || inr.rate > 100000 || !date(inr.date)))
    errors.push('Check the dated INR reference rate.');
  if(d.media && (![d.media.logoSrc,d.media.bannerSrc,d.media.bannerCardSrc,d.media.logoVariants?.light || undefined,
    d.media.logoVariants?.dark || undefined,...Object.values(d.media.teamLogos??{})].every(v=>v===undefined||asset(v)))) errors.push('Use saved site paths for manually supplied images.');
  if (d.supersededBy !== undefined && (typeof d.supersededBy !== 'string' || !/^[a-z0-9-]{3,100}$/.test(d.supersededBy) || d.supersededBy === d.id)) errors.push('Choose a different canonical event for this duplicate.');
  const registeredSources = new Set(d.sources.map(s => s.url));
  const sources = new Set(d.sources.filter(s => !s.retired).map(s => s.url));
  if (!d.sources.some(source => !source.retired) || d.sources.some(s => (s.retired !== undefined && s.retired !== true) || (!allowedSource(s.url, d.game) && !historicalSources.some(source =>
    source.url === s.url && source.label === s.label && source.checkedAt === s.checkedAt)) ||
    !text(s.label) || !Number.isFinite(Date.parse(s.checkedAt)))) errors.push('Use registered source URLs with real check times.');
  if (!d.evidence.length || d.evidence.some(e => !text(e.field, 100) || !text(e.quote, 2000) || !sources.has(e.sourceUrl))) errors.push('Add source evidence for this event.');
  if (d.importReceipts !== undefined && (!Array.isArray(d.importReceipts) || d.importReceipts.length > 250 ||
    new Set(d.importReceipts.map(receipt => JSON.stringify([receipt.sourceUrl, receipt.reference]))).size !== d.importReceipts.length ||
    d.importReceipts.some(receipt => !text(receipt.reference, 160) || !registeredSources.has(receipt.sourceUrl) || !/^[0-9a-f]{64}$/.test(receipt.digest) ||
      !Number.isFinite(Date.parse(receipt.checkedAt)) || !integer(receipt.matches, 1, 2000)))) errors.push('Check the saved results import references.');
  const teams = new Set(d.teams.map(t => t.id)), stages = new Set(d.stages.map(s => s.id));
  if (d.progressionFinalStageId !== undefined) {
    const final = d.stages.find(stage => stage.id === d.progressionFinalStageId);
    if (!final || final.advancement?.length) errors.push('Choose a stage with no outgoing routes as the Road to Final destination.');
  }
  if (d.smashChampionTeamId !== undefined && !teams.has(d.smashChampionTeamId)) errors.push('The Smash winner must be a registered team.');
  if (d.showTeamFlags !== undefined && typeof d.showTeamFlags !== 'boolean') errors.push('Choose whether to show team flags.');
  if (d.teams.some(team => team.qualification !== undefined && !text(team.qualification, 180))) errors.push('Check the team qualification labels.');
  for (const stage of d.stages) {
    const schedule = stage.schedule;
    if (schedule !== undefined && (!schedule || !date(schedule.startsOn) || !date(schedule.endsOn) || schedule.endsOn < schedule.startsOn ||
      schedule.days !== undefined && (!Array.isArray(schedule.days) || schedule.days.length > 100 || schedule.days.some(day =>
        !integer(day.day, 1, 100) || !date(day.date) || !integer(day.matches, 0, 100))))) errors.push('Check the stage schedule and dates.');
    if (stage.advancement !== undefined && (!Array.isArray(stage.advancement) || stage.advancement.length > 40 || stage.advancement.some(edge =>
      !stages.has(edge.targetStageId) || edge.targetStageId === stage.id || !text(edge.label) || !integer(edge.places, 1, 100) ||
      (edge.scope !== undefined && !["stage","group","day"].includes(edge.scope)) ||
      (edge.points !== undefined && !["carry","reset"].includes(edge.points)) ||
      (edge.topRanked !== undefined && edge.topRanked !== true) ||
      (edge.standingsBadge !== undefined && !["advance","second-chance","hidden"].includes(edge.standingsBadge)) ||
      !Array.isArray(edge.teamIds) || new Set(edge.teamIds).size !== edge.teamIds.length || edge.teamIds.some(id => !teams.has(id))))) errors.push('Check the stage qualification routes.');
    if (stage.outcomesOn !== undefined && !date(stage.outcomesOn)) errors.push('Enter a valid date for the stage outcomes.');
    errors.push(...standingsDisplayIssues(stage.standingsDisplay));
    if ((stage.eliminatedBadgeColor !== undefined && !validStandingsBadgeColor(stage.eliminatedBadgeColor)) ||
      (Array.isArray(stage.advancement) && stage.advancement.some(edge => edge.standingsBadgeColor !== undefined && !validStandingsBadgeColor(edge.standingsBadgeColor))))
      errors.push('Choose a valid color for each Points Table badge.');
    if (stage.eliminatedTeamIds !== undefined && (!Array.isArray(stage.eliminatedTeamIds) ||
      new Set(stage.eliminatedTeamIds).size !== stage.eliminatedTeamIds.length || stage.eliminatedTeamIds.some(id => !teams.has(id) ||
        stage.advancement?.some(route => route.teamIds.includes(id))))) errors.push('A team cannot advance and be eliminated in the same stage.');
  }
  const payouts = d.prizeBreakdown?.payouts;
  if (payouts !== undefined && (!Array.isArray(payouts) || payouts.length > 100 ||
    payouts.length && !/^[A-Z]{3}$/.test(d.prizeBreakdown.currency ?? '') ||
    new Set(payouts.map(row => JSON.stringify([row.stageId ?? null, row.place]))).size !== payouts.length ||
    payouts.some(row => !integer(row.place, 1, 100) || typeof row.amount !== 'number' || !Number.isFinite(row.amount) ||
      row.amount < 0 || row.amount > 1e10 || row.teamId !== undefined && !teams.has(row.teamId) ||
      row.stageId !== undefined && !stages.has(row.stageId)))) errors.push('Check prize places, stages, amounts, currency and teams.');
  const awardCategories = d.prizeBreakdown?.awardCategories;
  if (awardCategories !== undefined && (!Array.isArray(awardCategories) || awardCategories.length > 30 ||
    new Set(awardCategories).size !== awardCategories.length || awardCategories.some(label => !text(label, 100)))) errors.push('Check announced award categories.');
  if (d.podium !== undefined && (!Array.isArray(d.podium) || d.podium.length > 3 || new Set(d.podium.map(row => row.rank)).size !== d.podium.length ||
    d.podium.some(row => !text(row.id, 150) || !teams.has(row.teamId) || !integer(row.rank, 1, 3) || !integer(row.prizeInr, 0, 1e10) ||
      row.photoSrc !== undefined && !asset(row.photoSrc) || row.playerPhotos?.some(photo => !text(photo.name) || !asset(photo.src))))) errors.push('Check podium places, teams and saved photos.');
  if (teams.size !== d.teams.length || stages.size !== d.stages.length) errors.push('Team and stage IDs must be unique.');
  for (const t of d.teams) if (!text(t.id, 100) || !text(t.name) || (t.code !== undefined && !text(t.code, 12)) || !Array.isArray(t.roster) || t.roster.some(p => !text(p.id, 100) || !text(p.name) || !text(p.role) ||
    (p.isIgl !== undefined && typeof p.isIgl !== 'boolean') || (p.isStaff !== undefined && typeof p.isStaff !== 'boolean') || (p.isIgl && p.isStaff)) ||
    t.roster.filter(p => p.isIgl).length > 1 || new Set(t.roster.map(p => p.id)).size !== t.roster.length) errors.push('Check team and player identities.');
  for (const s of d.stages) {
    if (!text(s.id, 100) || !text(s.name) || !text(s.format) || !Array.isArray(s.rules) || s.rules.some(r => !text(r, 2000))) errors.push('Check the stage format and rules.');
    if (s.groups !== undefined && (!Array.isArray(s.groups) || s.groups.length > 64 || new Set(s.groups.map(group => group.name)).size !== s.groups.length ||
        s.groups.some(group => !text(group.name, 120) || !Array.isArray(group.teamIds) || new Set(group.teamIds).size !== group.teamIds.length || group.teamIds.some(id => !teams.has(id)))))
      errors.push('Assign registered teams to uniquely named groups.');
    if (s.scoring !== undefined && (d.format !== 'battle-royale' || !validCompetitionScoring(s.scoring) ||
        d.brMatches.some(match => match.stageId === s.id && match.results?.length > s.scoring.placementPoints.length)))
      errors.push('Provide placement points for every position in the stage and valid scoring rules.');
    if (s.scoring?.byGroup && (!s.groups?.length ||
        d.brMatches.some(match => match.stageId === s.id && !competitionScoringGroup(s.groups, match.results.map(row => row.teamId))) ||
        (d.fixtures ?? []).some(fixture => fixture.stageId === s.id && fixture.match && !fixture.cancelled && !competitionScoringGroup(s.groups, fixture.match.teamIds))))
      errors.push('Assign each match lobby to one group before calculating group standings.');
  }
  if (d.format === 'battle-royale' && d.series.length || d.format !== 'battle-royale' && (d.brMatches.length || d.standings.length)) errors.push('Results do not match this game format.');
  const ids = [...d.series, ...d.brMatches].map(m => m.id);
  if (new Set(ids).size !== ids.length) errors.push('Match IDs must be unique.');
  for (const m of d.brMatches) {
    if (!text(m.id, 100) || !stages.has(m.stageId) || !text(m.map) || !sources.has(m.sourceUrl) || !Array.isArray(m.results) || m.results.length < 2 || m.expectedTeams !== undefined && (!integer(m.expectedTeams, 2, 100) || m.results.length !== m.expectedTeams)) { errors.push('Check BR match identity, source and lobby.'); continue; }
    const ranks = m.results.map(r => r.placement);
    if (m.playedOn !== undefined && !date(m.playedOn) || m.results.some(row => row.bonusPoints !== undefined && !integer(row.bonusPoints, 0, 1000))) errors.push('Check match dates and bonus points.');
    if (m.startsAt !== null && (!Number.isFinite(Date.parse(m.startsAt)) || !/(Z|[+-]\d\d:\d\d)$/.test(m.startsAt))) errors.push('Match times need an explicit timezone.');
    if (new Set(ranks).size !== ranks.length || Math.max(...ranks) !== ranks.length || Math.min(...ranks) !== 1 || new Set(m.results.map(r => r.teamId)).size !== ranks.length || m.results.some(r => !teams.has(r.teamId) || !integer(r.placement, 1, 100) || !integer(r.eliminations, 0, 200) || r.points !== null && !integer(r.points))) errors.push('A BR scorecard needs every team’s distinct finishing placement and eliminations.');
  }
  for (const s of d.series) {
    if (!text(s.id, 100) || !stages.has(s.stageId) || !Array.isArray(s.teamIds) || s.teamIds.length !== 2 || s.teamIds[0] && s.teamIds[0] === s.teamIds[1] || s.teamIds.some(t => t !== null && !teams.has(t)) || s.bestOf !== null && !integer(s.bestOf, 1, 9) || !['scheduled', 'live', 'completed', 'reported'].includes(s.status) || !sources.has(s.sourceUrl) || !Array.isArray(s.maps) || !Array.isArray(s.score) || s.score.length !== 2) { errors.push('Check series teams, stage, format and source.'); continue; }
    if (['live', 'completed'].includes(s.status) && (s.bestOf === null || s.teamIds.some(t => t === null))) errors.push('A live or completed series needs confirmed teams and format.');
    if (s.startsAt !== null && (!Number.isFinite(Date.parse(s.startsAt)) || !/(Z|[+-]\d\d:\d\d)$/.test(s.startsAt))) errors.push('Match times need an explicit timezone.');
    if (s.nextSeriesId !== null && (s.nextSeriesId === s.id || !d.series.some(m => m.id === s.nextSeriesId))) errors.push('Bracket progression must reference another series.');
    const draw = s.allowDraw === true && s.bestOf % 2 === 0 && s.score[0] === s.score[1] && s.score[0] * 2 === s.bestOf;
    errors.push(...competitionSeriesScoreIssues(s));
    if (new Set(s.maps.map(m => m.id)).size !== s.maps.length) errors.push('Check map IDs and series length.');
    for (const m of s.maps) {
      const state = m.status ?? (m.winnerId ? 'completed' : 'scheduled');
      if (!text(m.id, 100) || !text(m.name) || !sources.has(m.sourceUrl) || !Array.isArray(m.score) || m.score.length !== 2 || m.score.some(n => n !== null && !integer(n)) || !['scheduled', 'live', 'completed'].includes(state) || d.format === 'codm' && !['Hardpoint', 'Search and Destroy', 'Control'].includes(m.mode)) { errors.push('Check map scores, winner and game mode.'); continue; }
      if (state === 'completed' && (m.score.some(n => n === null) || m.score[0] === m.score[1] || m.winnerId !== s.teamIds[m.score[0] > m.score[1] ? 0 : 1])) errors.push('Check map scores, winner and game mode.');
      if (state !== 'completed' && m.winnerId !== null) errors.push('An unfinished map cannot have a confirmed winner.');
      if (m.agentPicks !== undefined && (d.game !== 'valorant' || !Array.isArray(m.agentPicks) || m.agentPicks.length > 10 ||
        new Set(m.agentPicks.map(pick => JSON.stringify([pick.teamId,pick.playerId]))).size !== m.agentPicks.length ||
        m.agentPicks.some(pick => !s.teamIds.includes(pick.teamId) || !text(pick.agent,50) ||
          !d.teams.find(team => team.id === pick.teamId)?.roster.some(player => player.id === pick.playerId && !player.isStaff))))
        errors.push('Check the map agent picks and team rosters.');
      if (m.roundWinners !== undefined && (d.format !== 'tactical' || !Array.isArray(m.roundWinners) || m.roundWinners.length > 100 ||
        m.roundWinners.some(id => !id || !s.teamIds.includes(id)) || s.teamIds.some((id,index) =>
          m.score[index] != null && m.roundWinners.filter(winner => winner === id).length > m.score[index])))
        errors.push('Check that the recorded round wins agree with the map score.');
    }
    if (s.veto !== undefined && (!Array.isArray(s.veto) || s.veto.length > 20 || s.veto.some(item => !text(item,180)))) errors.push('Check the published series veto.');
    if (s.destinations) {
      if (!Array.isArray(s.destinations) || s.destinations.length > 2 || new Set(s.destinations.map(e => e.outcome)).size !== s.destinations.length) errors.push('Check bracket winner and loser destinations.');
      else for (const edge of s.destinations) { const target = d.series.find(m => m.id === edge.seriesId); if (!['win', 'loss'].includes(edge.outcome) || ![0, 1].includes(edge.slot) || !target || target === s) errors.push('Check bracket winner and loser destinations.'); else if (s.status === 'completed' && !draw && target.teamIds[edge.slot] !== null) { const winner = s.score[0] > s.score[1] ? 0 : 1; if (target.teamIds[edge.slot] !== s.teamIds[edge.outcome === 'win' ? winner : 1 - winner]) errors.push('Bracket destination contradicts the source result.'); } }
    }
  }
  const visiting = new Set(), visited = new Set();
  const visit = id => { if (visiting.has(id)) return false; if (visited.has(id)) return true; visiting.add(id); const row = d.series.find(s => s.id === id); for (const next of [...(row?.destinations ?? []).map(e => e.seriesId), ...(row?.nextSeriesId ? [row.nextSeriesId] : [])]) if (!visit(next)) return false; visiting.delete(id); visited.add(id); return true; };
  if (d.series.some(s => !visit(s.id))) errors.push('Bracket progression contains a cycle.');
  for (const b of d.standings) if (!stages.has(b.stageId) || b.throughMatch !== null && !integer(b.throughMatch, 1) || !sources.has(b.sourceUrl) || !Array.isArray(b.rows) || new Set(b.rows.map(r => r.teamId)).size !== b.rows.length || new Set(b.rows.map(r => r.rank)).size !== b.rows.length || b.rows.some(r => !teams.has(r.teamId) || !integer(r.rank, 1) || r.played !== null && !integer(r.played, 0, b.throughMatch ?? 1000000) || !integer(r.points) || r.wins !== null && !integer(r.wins, 0, r.played ?? 1000000) || r.eliminations !== null && !integer(r.eliminations))) errors.push('Check the cumulative standings and checkpoint.');
  const metrics = d.format === 'battle-royale' ? ['kills', 'eliminations', 'damage', 'knocks', 'assists', 'survivalSeconds', 'averageSurvivalSeconds', 'matches', 'mostEliminations', 'zeroEliminationMatches', 'fivePlusEliminationMatches'] : ['kills', 'deaths', 'assists', 'damage', 'headshots', 'adr', 'acs', 'rating', 'matches', 'plants', 'defuses'];
  const statMatchStages = new Map([...(d.matchStandings ?? []), ...d.brMatches, ...d.series].map(match => [match.id, match.stageId]));
  const editablePlayerMetrics = ['eliminations', 'damage', 'knocks', 'assists', 'survivalSeconds'];
  const scorecards = new Map(d.brMatches.map(match => [match.id, match]));
  for (const stat of d.statistics ?? []) {
    const player = d.teams.find(t => t.id === stat.teamId)?.roster.find(p => p.id === stat.playerId);
    if (!text(stat.id, 100) || !player || !stages.has(stat.stageId) || !sources.has(stat.sourceUrl) ||
      stat.matchId !== null && statMatchStages.get(stat.matchId) !== stat.stageId || !stat.metrics ||
      Object.entries(stat.metrics).some(([k, v]) => !metrics.includes(k) || v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v < 0))) {
      errors.push('Check player statistics and their source scope.');
      continue;
    }
    if (stat.editedMetrics !== undefined && (d.format !== 'battle-royale' || player.isStaff ||
      !scorecards.get(stat.matchId)?.results.some(result => result.teamId === stat.teamId) ||
      !Array.isArray(stat.editedMetrics) || stat.editedMetrics.length === 0 ||
      new Set(stat.editedMetrics).size !== stat.editedMetrics.length ||
      stat.editedMetrics.some(key => !editablePlayerMetrics.includes(key) ||
        stat.metrics[key] !== null && !Number.isSafeInteger(stat.metrics[key])) || stat.metrics.matches !== 1)) {
      errors.push('Check the edited player stats against this match roster.');
    }
  }
  for (const stat of d.teamStatistics ?? []) if (!text(stat.id, 100) || !teams.has(stat.teamId) || !stages.has(stat.stageId) || !sources.has(stat.sourceUrl) || !stat.metrics || Object.entries(stat.metrics).some(([k, v]) => !metrics.includes(k) || v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v < 0))) errors.push('Check team statistics and their source scope.');
  for (const board of d.matchStandings ?? []) if (!text(board.id, 100) || !stages.has(board.stageId) || !sources.has(board.sourceUrl) || !text(board.map) || !Array.isArray(board.rows) || !board.rows.length || new Set(board.rows.map(r => r.teamId)).size !== board.rows.length || new Set(board.rows.map(r => r.scoreboardRank)).size !== board.rows.length || board.rows.some(r => !teams.has(r.teamId) || !integer(r.scoreboardRank, 1) || !integer(r.placementPoints) || !integer(r.eliminations) || !integer(r.points) || r.placementPoints + r.eliminations !== r.points)) errors.push('Check per-match scoreboard rows; scoreboard rank is not finishing placement.');
  if (d.matchStandings?.some(board => board.winnerTeamId !== undefined && !board.rows?.some(row => row.teamId === board.winnerTeamId))) errors.push('The confirmed match winner must be on the points table.');
  const external = value => { try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } };
  const scheduled = [...d.brMatches, ...d.series, ...(d.fixtures ?? [])];
  if(d.broadcasts && (!Array.isArray(d.broadcasts)||d.broadcasts.length>300||d.broadcasts.some(b=>
    !text(b.id,150)||!text(b.title)||!external(b.url)||!sources.has(b.sourceUrl)||!['channel','live','recording','trailer'].includes(b.kind)||
    b.channelName !== undefined && !text(b.channelName,180) ||
    b.feed !== undefined && !["main","map","team-pov"].includes(b.feed) ||
    b.startSeconds !== undefined && (b.kind !== "recording" || !integer(b.startSeconds,0,86400)) ||
    b.language !== undefined && !text(b.language,80) || b.airedOn !== undefined && !date(b.airedOn) || b.stageId != null && !stages.has(b.stageId) ||
    b.matchId != null && !scheduled.some(match => match.id === b.matchId && (!b.stageId || match.stageId === b.stageId)))))
    errors.push('Check broadcast links, match assignments and their event source.');
  const scheduledNumbers = new Set();
  for (const fixture of d.fixtures ?? []) {
    if (!text(fixture.id, 150) || !stages.has(fixture.stageId) || !text(fixture.label) || !sources.has(fixture.sourceUrl) || ['broadcastUrl','resultImageUrl','teamListImageUrl'].some(k => fixture[k] !== undefined && !external(fixture[k])) || fixture.startsAt !== null && (!Number.isFinite(Date.parse(fixture.startsAt)) || !/(Z|[+-]\d\d:\d\d)$/.test(fixture.startsAt))) errors.push('Check fixture identities, timezone and source.');
    if (!fixture.match) continue;
    const { number, map, teamIds } = fixture.match;
    const key = fixture.stageId + ':' + number;
    const scorecard = d.brMatches.find(match => match.id === fixture.id);
    if (fixture.cancelled !== undefined && (fixture.cancelled !== true || scorecard || d.matchStandings?.some(board => board.id === fixture.id)) ||
        d.format !== 'battle-royale' || scheduledNumbers.has(key) || !integer(number, 1, 1000) || !text(map, 80) ||
        !Array.isArray(teamIds) || teamIds.length < 2 || teamIds.length > 100 || new Set(teamIds).size !== teamIds.length ||
        teamIds.some(id => !teams.has(id)) || d.brMatches.some(match => match.id !== fixture.id && match.stageId === fixture.stageId && match.number === number) ||
        scorecard && (scorecard.stageId !== fixture.stageId || scorecard.number !== number || scorecard.map !== map ||
          scorecard.results.length !== teamIds.length || scorecard.results.some(row => !teamIds.includes(row.teamId))))
      errors.push('Check scheduled match numbers, stage and participants.');
    scheduledNumbers.add(key);
  }
  for (const key of ['statistics','teamStatistics','fixtures','matchStandings']) if (new Set((d[key] ?? []).map(v => v.id)).size !== (d[key] ?? []).length) errors.push('Check duplicate statistics, fixture or scoreboard IDs.');
  if (d.format === 'battle-royale') {
    const playerScopes = (d.statistics ?? []).map(row => JSON.stringify([row.stageId, row.teamId, row.playerId, row.matchId]));
    if (new Set(playerScopes).size !== playerScopes.length) errors.push('Use one player statistics record per team, stage and match.');
  }
  for (const a of d.awards) {
    if (!text(a.title) || !text(a.recipient) || !sources.has(a.sourceUrl)) errors.push('Awards need a named recipient and source.');
    const team = a.recipientTeamId && d.teams.find(row => row.id === a.recipientTeamId);
    if (a.recipientTeamId !== undefined && !team || a.recipientPlayerId !== undefined && !team?.roster?.some(player => player.id === a.recipientPlayerId))
      errors.push('Choose a registered team or player for linked awards.');
    if (a.photoSrc !== undefined && !asset(a.photoSrc) || a.description !== undefined && !text(a.description, 700)) errors.push('Use a saved award photo and a short caption.');
    if (a.presentation !== undefined && (!text(a.presentation.id, 150) || !['Tournament', 'Grand Finals'].includes(a.presentation.scope) ||
      a.presentation.prizeInr !== undefined && !integer(a.presentation.prizeInr, 0, 1e10) ||
      a.presentation.rewardLabel !== undefined && !text(a.presentation.rewardLabel, 160))) errors.push('Check the award scope, prize amount and reward label.');
  }
  if (d.coverage === 'complete' && (!d.teams.length || !d.stages.length || !(d.brMatches.length || d.standings.length || d.series.length))) errors.push('Complete coverage needs participants, stages and results.');
  if (d.status === 'upcoming' && (d.brMatches.length || d.standings.length || d.series.some(s => s.status !== 'scheduled') || d.awards.length)) errors.push('Upcoming events cannot contain completed results.');
  return [...new Set(errors)];
}
