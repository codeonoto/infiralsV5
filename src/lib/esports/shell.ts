/** Esports About uses the standard site chrome. */
export function isAdminWorkspacePath(pathname:string):boolean {
  return pathname==="/admin"||pathname.startsWith("/admin/");
}

export function isPublicEsportsWorkspacePath(pathname: string): boolean {
  return (pathname === "/esports" || pathname.startsWith("/esports/"))
    && pathname !== "/esports/about" && !pathname.startsWith("/esports/about/");
}

export function isEsportsWorkspacePath(pathname: string): boolean {
  return isAdminWorkspacePath(pathname) || isPublicEsportsWorkspacePath(pathname);
}

/** A persistent workspace doesn't need a full-page cover between its sections. */
export function isInstantEsportsNavigation(from: string, to: string): boolean {
  if (!isEsportsWorkspacePath(from)) return false;
  const account = to === "/auth" || to.startsWith("/auth/") || to === "/account" || to.startsWith("/account/");
  const sameWorkspace = isEsportsWorkspacePath(to) && isAdminWorkspacePath(from) === isAdminWorkspacePath(to);
  return account || sameWorkspace;
}
