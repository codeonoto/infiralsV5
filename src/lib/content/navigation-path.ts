// Match server rewrite destinations to the URL shown in the browser.
// Contains no editorial records or eligibility decisions.
export function contentNavigationPath(pathname: string | null) {
  const prefix = "/dev/content-c1/local";
  const path = pathname ?? "/";
  return path.startsWith(prefix + "/") ? path.slice(prefix.length) : path;
}
