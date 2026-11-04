export type SiteThemePreference = "light" | "dark" | "system";
export type SiteThemeMode = "light" | "dark";
export const siteThemeKey = "infirals.site.theme.v1";
export const siteThemeEvent = "infirals:site-theme";
export function editorialThemePath(path: string) {
  return /^\/(?:xstudios?|xskills?|creators|guides|news|blogs?|about|careers?|store|terms|privacy|cookies)(?:\/|$)/.test(path) || path === "/esports/about";
}
export function independentThemePath(path: string) {
  return /^\/realms(?:\/|$)/.test(path) || /^\/u(?:\/|$)/.test(path) || /^\/account\/profile(?:\/|$)/.test(path) || path.startsWith("/dev/profile");
}
export function normalizeSiteTheme(value: unknown): SiteThemePreference {
  return value === "dark" ? "dark" : "light";
}
export function resolveSiteTheme(preference: SiteThemePreference, systemDark: boolean): SiteThemeMode {
  void systemDark;
  return preference === "dark" ? "dark" : "light";
}
// Runs before paint. A fresh visitor retains the approved light appearance.
export const siteThemeBootstrap = `(()=>{let p="light";try{p=localStorage.getItem("${siteThemeKey}")||"light"}catch{}const m=p==="dark"?"dark":"light";const a=location.pathname.split("/");const x=a[1]==="realms"||a[1]==="u"||a[1]==="account"&&a[2]==="profile"||location.pathname.startsWith("/dev/profile");document.documentElement.dataset.siteTheme=x?"light":m;document.documentElement.dataset.themeScope=x?"independent":"global";document.documentElement.dataset.publicPalette=(${editorialThemePath.toString()})(location.pathname)?"editorial":"default";})();`;
