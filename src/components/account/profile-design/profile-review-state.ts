export function profileReviewPolicy(panel: string, state: string) {
  const comingSoon = panel === "coins" || panel === "redeem";
  return { comingSoon, loading: !comingSoon && state === "Loading", error: !comingSoon && state === "Error", empty: !comingSoon && state === "Empty" && ["overview", "favourites", "socials", "blocked-users"].includes(panel) };
}
