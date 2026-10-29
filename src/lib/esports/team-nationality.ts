import { teamCountries } from "./team-countries";

const codes = new Set(teamCountries.map(country => country.value));
export function normalizeTeamCountry(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const code = value.trim().toUpperCase();
  return codes.has(code) ? code : undefined;
}

/** Unknown countries never imply India; Indian-only tables need no flags. */
export function showTeamFlags(teams: readonly { countryCode?: string }[]): boolean {
  return teams.some(team => {
    const country = normalizeTeamCountry(team.countryCode);
    return country !== undefined && country !== "IN";
  });
}

export function teamCountryName(value: string): string {
  return teamCountries.find(country => country.value === value)?.label ?? value;
}
