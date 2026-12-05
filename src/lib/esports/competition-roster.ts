import type { Competition, CompetitionAward, CompetitionTeam } from "./competition";
import type { EventRosterMember } from "./types";

export function competitionRoster(team: CompetitionTeam): EventRosterMember[] {
  return team.roster.map(player => {
    const isStaff = player.isStaff ?? /coach|manager|analyst|staff/i.test(player.role);
    return { ...player, isStaff, isIgl: !isStaff && (player.isIgl ?? /\bigl\b/i.test(player.role)) };
  });
}

export function competitionAwardRecipient(event: Competition, award: CompetitionAward) {
  const team = event.teams.find(row => row.id === award.recipientTeamId);
  if (award.recipientPlayerId) return team?.roster.find(player => player.id === award.recipientPlayerId)?.name ?? award.recipient;
  return award.recipient.trim() || team?.name || award.recipient;
}

export function namedAwardPlayer(roster: readonly EventRosterMember[], name: string) {
  const matches = roster.filter(player => !player.isStaff && player.name.trim().toLowerCase() === name.trim().toLowerCase());
  return matches.length === 1 ? matches[0] : undefined;
}

export function isMvpAward(title: string) {
  return /\bm\.?v\.?p\b|\bmost valuable player\b/i.test(title);
}

export function competitionPublicAwards(event: Pick<Competition,"status"> & Partial<Pick<Competition,"awards">>) {
  const awards = event.awards ?? [];
  return event.status === "completed" ? awards : awards.filter(award => !isMvpAward(award.title));
}
