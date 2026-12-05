/** @param {import('./competition').Competition} event */
export function competitionPublishIssues(event) {
  /** @type {{ section: 'event' | 'matches', message: string }[]} */
  const issues = [];
  if (event.status === 'unverified') issues.push({ section: 'event', message: 'Choose an event status before publishing.' });
  if (event.supersededBy) issues.push({ section: 'event', message: 'Open the canonical event to publish changes.' });
  const results = event.brMatches.some(match => match?.results?.length > 0)
    || event.series.some(series => series?.status === 'completed')
    || event.matchStandings?.some(board => board?.rows?.length > 0)
    || event.standings.some(board => board?.rows?.length > 0)
    || event.lifecycle?.sourceState === 'completed' && event.podium?.some(finish => finish.rank === 1);
  if (event.status === 'completed' && !results) {
    issues.push({ section: 'matches', message: 'Add a verified result before publishing this event as completed.' });
  }
  const prizes = event.prizeBreakdown;
  const announced = /^([A-Z]{3})\s*([\d,]+(?:\.\d+)?)$/i.exec(event.prizePool?.trim() ?? '');
  const amountInCents = value => {
    const amount = /^([A-Z]{3})\s*([\d,]+(?:\.\d+)?)$/i.exec(value?.trim() ?? '');
    return amount?.[1].toUpperCase() === prizes?.currency ? Math.round(Number(amount[2].replaceAll(',', '')) * 100) : null;
  };
  if (prizes && prizes.inrReference !== undefined) {
    const total = amountInCents(event.prizePool), team = amountInCents(prizes.team), individual = amountInCents(prizes.individual);
    const allocated = prizes.payouts?.reduce((sum, row) => sum + Math.round(row.amount * 100), 0) ?? 0;
    if (total !== null && (team ?? 0) + (individual ?? 0) > total)
      issues.push({ section:'event', message:'Team prizes and individual awards exceed the total prize pool.' });
    const available = team ?? (total !== null ? total - (individual ?? 0) : null);
    if (available !== null && allocated > available)
      issues.push({ section:'event', message:'Placement payouts exceed the amount available for team prizes.' });
    return issues;
  }
  if (Array.isArray(prizes?.payouts) && prizes.payouts.length && announced?.[1].toUpperCase() === prizes.currency) {
    const total = prizes.payouts.reduce((sum, row) => sum + Math.round(row.amount * 100), 0);
    if (total > Math.round(Number(announced[2].replaceAll(',', '')) * 100))
      issues.push({ section:'event', message:'Placement payouts exceed the announced prize pool.' });
  }
  return issues;
}
