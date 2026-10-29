/** The separate public About Esports campaign keeps the standard site chrome. */
export function isAdminWorkspacePath(pathname:string):boolean {
  return pathname==="/admin"||pathname.startsWith("/admin/");
}

export function isEsportsWorkspacePath(pathname: string): boolean {
  if(isAdminWorkspacePath(pathname))return true;
  return (pathname === "/esports" || pathname.startsWith("/esports/"))
    && pathname !== "/esports/about" && !pathname.startsWith("/esports/about/");
}

/** Account flows and internal Studio navigation stay instant. */
export function isInstantEsportsNavigation(from: string, to: string): boolean {
  const account = to === "/auth" || to.startsWith("/auth/") || to === "/account" || to.startsWith("/account/");
  const withinStudio=isAdminWorkspacePath(from)&&isAdminWorkspacePath(to);
  return isEsportsWorkspacePath(from) && (account||withinStudio);
}
