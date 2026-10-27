/** The separate public About Esports campaign keeps the standard site chrome. */
export function isEsportsWorkspacePath(pathname: string): boolean {
  if(pathname==="/admin/esports"||pathname.startsWith("/admin/esports/"))return true;
  return (pathname === "/esports" || pathname.startsWith("/esports/"))
    && pathname !== "/esports/about" && !pathname.startsWith("/esports/about/");
}

/** Only the site/About exits need strips from the esports workspace. */
export function isInstantEsportsNavigation(from: string, to: string): boolean {
  const account = to === "/auth" || to.startsWith("/auth/") || to === "/account" || to.startsWith("/account/");
  const admin=from.startsWith("/admin/esports")||to.startsWith("/admin/esports");
  return isEsportsWorkspacePath(from) && (account||admin&&isEsportsWorkspacePath(to));
}
