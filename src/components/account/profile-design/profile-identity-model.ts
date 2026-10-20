export type ProfileIdentity = { displayName: string; firstName: string; lastName: string; bio: string; dob: string; pronouns: string; location: string; avatar: string; blockAvatar?: string; birthdayWishes: boolean };
export const emptyIdentity: ProfileIdentity = { displayName: "player_one", firstName: "", lastName: "", bio: "", dob: "", pronouns: "none", location: "", avatar: "", birthdayWishes: false };
export const bioWordLimit = 50;
export const bioCharacterLimit = 250;
export function wordCount(value: string) { return value.trim() ? value.trim().split(/\s+/u).length : 0; }
export function validBio(value: string) { return Array.from(value).length <= bioCharacterLimit && wordCount(value) <= bioWordLimit; }
export function validUsername(value: string) { return /^[a-z0-9][a-z0-9_]{2,23}$/.test(value); }
export function nextRenameDate(value: string) {
  return new Date(new Date(value).getTime() + 90 * 24 * 60 * 60 * 1000).toISOString();
}
export function squareCrop(width: number, height: number, zoom: number, x: number, y: number) {
  const size = Math.min(width, height) / Math.max(1, zoom);
  return { size, x: (width - size) * Math.min(1, Math.max(0, x)), y: (height - size) * Math.min(1, Math.max(0, y)) };
}
