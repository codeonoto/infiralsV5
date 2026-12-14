const validTime = value => typeof value === 'string' && /(Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
export function sourceLifecycle(document, state, url, now, stageId = null) {
  if (!['upcoming','ongoing','completed','cancelled'].includes(state)) return document;
  if (!document.sources.some(s => s.url === url)) throw Error('Lifecycle evidence needs a registered event source.');
  document.lifecycle = { ...document.lifecycle, sourceState: state, sourceUrl: url, observedAt: now, stageId: stageId ?? document.lifecycle?.stageId ?? null };
  document.status = document.lifecycle.editorStatus?.status ?? state;
  if (document.status === 'completed' || document.status === 'cancelled') document.liveUntil = null;
  return document;
}

/** @param {import('./competition').Competition} document
 *  @param {import('./competition').CompetitionStatus} status */
export function setCompetitionStatus(document, status, at = new Date().toISOString()) {
  const lifecycle = { ...document.lifecycle, editorStatus: { status, at } };
  if (status !== 'ongoing') delete lifecycle.matchControl;
  return { ...document, status, lifecycle, liveUntil: null };
}

/** An event window opens a results feed, never a match-level LIVE claim. */
export function competitionLifecycle(document, now = new Date().toISOString()) {
  const moment = Date.parse(now), day = new Date(moment + 330 * 60000).toISOString().slice(0,10);
  const editorial = document.lifecycle?.editorStatus?.status;
  const sourceState = editorial ?? document.lifecycle?.sourceState ?? (document.status !== 'unverified' ? document.status : null);
  const closedBySource = ['completed','cancelled'].includes(sourceState);
  const observed=Date.parse(document.lifecycle?.observedAt??(document.sources??[]).map(s=>s.checkedAt).sort().at(-1)??'');
  const control = document.lifecycle?.matchControl;
  const fixtures = (document.fixtures ?? []).filter(fixture => !fixture.cancelled);
  const activeMatch = control && [...fixtures, ...(document.series ?? []), ...(document.brMatches ?? [])].find(match => match.id === control.id);
  const completed = activeMatch && ((document.brMatches ?? []).some(match => match.id === activeMatch.id) ||
    document.matchStandings?.some(match => match.id === activeMatch.id) || activeMatch.status === 'completed');
  const controlAt = control && validTime(control.at) ? Date.parse(control.at) : NaN;
  const manualLive = Boolean(activeMatch && !completed && control.state === 'live' && controlAt <= moment && moment - controlAt < 15 * 60000);
  const freshLive = control ? manualLive : validTime(document.liveUntil) && observed<=moment && Date.parse(document.liveUntil)>observed && Date.parse(document.liveUntil)-observed<=15*60000 && Date.parse(document.liveUntil) > moment;
  const times=fixtures.map(f=>f.startsAt).filter(validTime).map(Date.parse).sort((a,b)=>a-b);
  // Date-only international schedules get a full extra day before closing an unconfirmed feed.
  const graceEnd = document.endsOn ? Date.parse(document.endsOn + 'T23:59:59Z') + 86400000 : null;
  // Preserve the full fixture window when emitting a trimmed live feed or catalog summary.
  const windowStart=validTime(document.lifecycle?.windowStartsAt)?Date.parse(document.lifecycle.windowStartsAt):times.length?times[0]-2*3600000:null;
  const fixtureEnd=times.length?times.at(-1)+86400000:null;
  const priorEnd=validTime(document.lifecycle?.windowEndsAt)?Date.parse(document.lifecycle.windowEndsAt):null;
  const windowEnd=graceEnd??(fixtureEnd!==null&&priorEnd!==null?Math.max(fixtureEnd,priorEnd):fixtureEnd??priorEnd);
  const closedBySchedule = !freshLive && windowEnd!==null&&moment>windowEnd;
  const starts = document.startsOn && document.startsOn <= day;
  const ongoing = !closedBySource && !closedBySchedule && (freshLive || sourceState === 'ongoing' || !editorial &&
    (starts && (document.endsOn ? day <= document.endsOn : document.startsOn === day) || !document.startsOn&&windowStart!==null&&windowEnd!==null&&moment>=windowStart&&moment<=windowEnd));
  const stages = new Set((document.stages??[]).map(s=>s.id));
  const recent = [...(document.brMatches??[]), ...(document.series??[]), ...fixtures].filter(m=>stages.has(m.stageId) && (!m.startsAt || Date.parse(m.startsAt)<=moment)).sort((a,b)=>String(b.startsAt??'').localeCompare(String(a.startsAt??'')))[0];
  const stageId = stages.has(document.lifecycle?.stageId) ? document.lifecycle.stageId : recent?.stageId ?? document.standings?.at(-1)?.stageId ?? document.stages?.[0]?.id ?? null;
  /** @type {'cancelled'|'completed'|'schedule-ended'|'ongoing'|'upcoming'} */
  const phase = sourceState === 'cancelled' ? 'cancelled' : closedBySource ? 'completed' : closedBySchedule ? 'schedule-ended' : ongoing ? 'ongoing' : 'upcoming';
  /** @type {'live' | 'break' | 'result-pending' | 'completed' | null} */
  const matchState = !activeMatch ? null : completed ? 'completed' : control.state === 'live' && !manualLive ? 'result-pending' : control.state;
  const completedFeed = Boolean(phase === 'completed' && document.liveFeed?.enabled === true
    && validTime(document.liveFeed?.completedUntil) && Date.parse(document.liveFeed.completedUntil) > moment);
  const hasFeedContent = Boolean(document.teams?.length || document.series?.length || fixtures.length
    || document.brMatches?.length || document.standings?.length || document.lifecycle?.feedVisible);
  return { phase, feedVisible: Boolean(((ongoing && document.liveFeed?.enabled !== false) || completedFeed) && hasFeedContent),
    matchLive: Boolean(ongoing && freshLive && document.liveFeed?.showLiveBadge !== false), stageId, activeMatchId: activeMatch?.id ?? null, matchState,
    windowStartsAt:windowStart===null?null:new Date(windowStart).toISOString(),windowEndsAt:windowEnd===null?null:new Date(windowEnd).toISOString(),
    closureReason: closedBySource ? editorial ? 'Studio closed the event' : 'Source confirmed event closure' : closedBySchedule ? 'Scheduled event window ended; final results may still be incomplete' : null };
}

/** Small published-only envelope for the existing public polling loop. */
export function competitionFeedDocument(document, now) {
  const d = structuredClone(document), state = competitionLifecycle(d,now);
  d.lifecycle = {...d.lifecycle,...state};
  d.teams = d.teams.map(t=>({...t,roster:[]})); d.statistics=[]; d.teamStatistics=[]; d.evidence=[];
  d.brMatches=d.brMatches.slice(-18); d.matchStandings=(d.matchStandings??[]).slice(-6);
  const moment=Date.parse(now);
  const activeSeries = d.series.find(m => m.id === state.activeMatchId);
  const activeFixture = (d.fixtures ?? []).find(m => m.id === state.activeMatchId && !m.cancelled);
  d.series=d.series.filter(m=>m.id!==state.activeMatchId&&(m.status==='live'||m.status==='reported'||!m.startsAt||Math.abs(Date.parse(m.startsAt)-moment)<2*86400000)).slice(-40);
  d.fixtures=(d.fixtures??[]).filter(m=>!m.cancelled&&m.id!==state.activeMatchId&&(!m.startsAt||Math.abs(Date.parse(m.startsAt)-moment)<2*86400000)).slice(-30);
  if (activeSeries) d.series.push(activeSeries);
  if (activeFixture) d.fixtures.push(activeFixture);
  return d;
}
