export const companyRoutes = ["/about", "/careers"];

export function isCompanyRoute(pathname: string) {
  return companyRoutes.includes(pathname) || pathname === "/blog" || pathname.startsWith("/blog/") || pathname.startsWith("/careers/");
}
