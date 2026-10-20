// Auth and the profile workspace use site transitions; callbacks and setup skip them.
export function isAccountFlowRoute(pathname: string): boolean {
  if (pathname === "/account/profile/edit") return false;
  return pathname.startsWith("/auth/") || pathname === "/account" || pathname.startsWith("/account/");
}
