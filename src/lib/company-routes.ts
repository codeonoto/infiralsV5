export const companyRoutes = ["/about", "/careers", "/terms", "/privacy"];

export function isCompanyRoute(pathname: string) {
  return companyRoutes.includes(pathname) || pathname === "/blog" || pathname.startsWith("/blog/") || pathname.startsWith("/careers/");
}
