const sections = ["overview", "public-profile", "progress", "favourites", "socials", "account", "notifications", "blocked-users", "billing", "coins", "redeem"];

export function profileSection(value: string | null): string {
  if (value === "blocked-users") return "socials";
  return value && sections.includes(value) ? value : "overview";
}
