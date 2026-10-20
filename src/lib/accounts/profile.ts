export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_]{2,23}$/;
export const ACCOUNT_TERMS_VERSION = "2026-10-18";

export function normalizeUsername(value: string) { return value.trim().toLowerCase(); }
export function validUsername(value: string) { return USERNAME_PATTERN.test(value); }

export function validBirthdate(value: string, today = new Date().toISOString().slice(0, 10)) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "0001-01-01" || value > today) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
