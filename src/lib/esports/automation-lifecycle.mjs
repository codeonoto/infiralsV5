const validTime = value => typeof value === 'string' && /(Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
export function sourceLifecycle(document, state, url, now, stageId = null) {
  if (!['upcoming','ongoing','completed','cancelled'].includes(state)) return document;
  if (!document.sources.some(s => s.url === url)) throw Error('Lifecycle evidence needs a registered event source.');
  document.lifecycle = { ...document.lifecycle, sourceState: state, sourceUrl: url, observedAt: now, stageId: stageId ?? document.lifecycle?.stageId ?? null };
  document.status = state;
  if (state === 'completed' || state === 'cancelled') document.liveUntil = null;
  return document;
}

/** An event window opens a results feed, never a match-level LIVE claim. */
export function competitionLifecycle(document, now = new Date().toISOString()) {
  const moment = Date.parse(now), day = new Date(moment + 330 * 60000).toISOString().slice(0,10);
  const sourceState = document.lifecycle?.sourceState ?? (document.status !== 'unverified' ? document.status : null);
  const closedBySource = ['completed','cancelled'].includes(sourceState);
  const observed=Date.parse(document.lifecycle?.observedAt??(document.sources??[]).map(s=>s.checkedAt).sort().at(-1)??'');
  const freshLive = validTime(document.liveUntil) && observed<=moment && Date.parse(document.liveUntil)>observed && Date.parse(document.liveUntil)-observed<=15*60000 && Date.parse(document.liveUntil) > moment;
  const times=(document.fixtures??[]).map(f=>f.startsAt).filter(validTime).map(Date.parse).sort((a,b)=>a-b);
  // Date-only international schedules get a full extra day before closing an unconfirmed feed.
  const graceEnd = document.endsOn ? Date.parse(document.endsOn + 'T23:59:59Z') + 86400000 : null;
  // Preserve the full fixture window when emitting a trimmed live feed or catalog summary.
  const windowStart=validTime(document.lifecycle?.windowStartsAt)?Date.parse(document.lifecycle.windowStartsAt):times.length?times[0]-2*3600000:null;
  const fixtureEnd=times.length?times.at(-1)+86400000:null;
  const priorEnd=validTime(document.lifecycle?.windowEndsAt)?Date.parse(document.lifecycle.windowEndsAt):null;
  const windowEnd=graceEnd??(fixtureEnd!==null&&priorEnd!==null?Math.max(fixtureEnd,priorEnd):fixtureEnd??priorEnd);
  const closedBySchedule = !freshLive && windowEnd!==null&&moment>windowEnd;
  const starts = document.startsOn && document.startsOn <= day;
  const ongoing = !closedBySource && !closedBySchedule && (freshLive || sourceState === 'ongoing' || starts && (document.endsOn ? day <= document.endsOn : document.startsOn === day) || !document.startsOn&&windowStart!==null&&windowEnd!==null&&moment>=windowStart&&moment<=windowEnd);
  const stages = new Set((document.stages??[]).map(s=>s.id));
  const recent = [...(document.brMatches??[]), ...(document.series??[]), ...(document.fixtures ?? [])].filter(m=>stages.has(m.stageId) && (!m.startsAt || Date.parse(m.startsAt)<=moment)).sort((a,b)=>String(b.startsAt??'').localeCompare(String(a.startsAt??'')))[0];
  const stageId = stages.has(document.lifecycle?.stageId) ? document.lifecycle.stageId : recent?.stageId ?? document.standings?.at(-1)?.stageId ?? document.stages?.[0]?.id ?? null;
  return { phase: sourceState === 'cancelled' ? 'cancelled' : closedBySource ? 'completed' : closedBySchedule ? 'schedule-ended' : ongoing ? 'ongoing' : 'upcoming', feedVisible: Boolean(ongoing && (document.teams?.length || document.series?.length || document.fixtures?.length || document.lifecycle?.feedVisible)), matchLive: Boolean(ongoing && freshLive), stageId,windowStartsAt:windowStart===null?null:new Date(windowStart).toISOString(),windowEndsAt:windowEnd===null?null:new Date(windowEnd).toISOString(), closureReason: closedBySource ? 'Source confirmed event closure' : closedBySchedule ? 'Scheduled event window ended; final results may still be incomplete' : null };
}

/** Small published-only envelope for the existing public polling loop. */
export function competitionFeedDocument(document, now) {
  const d = structuredClone(document), state = competitionLifecycle(d,now);
  d.lifecycle = {...d.lifecycle,...state};
  d.teams = d.teams.map(t=>({...t,roster:[]})); d.statistics=[]; d.teamStatistics=[]; d.evidence=[];
  d.brMatches=d.brMatches.slice(-18); d.matchStandings=(d.matchStandings??[]).slice(-6);
  const moment=Date.parse(now);
  d.series=d.series.filter(m=>m.status==='live'||m.status==='reported'||!m.startsAt||Math.abs(Date.parse(m.startsAt)-moment)<2*86400000).slice(-40);
  d.fixtures=(d.fixtures??[]).filter(m=>!m.startsAt||Math.abs(Date.parse(m.startsAt)-moment)<2*86400000).slice(-30);
  return d;
}
