// Sign-in returns only to safe same-site destinations: canonical profile pages or
// public article paths. Absolute URLs, protocol-relative URLs and auth/API paths
// always fall back to the account page.
export function profileReturnPath(value: string | null | undefined) {
  if (!value) return "/account";
  let url: URL;
  try {
    url = new URL(value, "https://infirals.local");
  } catch {
    return "/account";
  }
  if (url.origin !== "https://infirals.local") return "/account";
  const path = url.pathname;
  if (/^\/u\/[a-z0-9][a-z0-9_]{2,23}$/.test(path)) return path;
  if (/^\/(?:news|guides|blog)\/[a-z0-9][a-z0-9/_-]*$/i.test(path)) return `${path}${url.search}`;
  if (/^\/article-preview\/[a-z0-9-]{1,80}$/.test(path)) return path;
  return "/account";
}

export function accountCompletionPath(value: string | null | undefined, guarded: boolean) {
  const destination = profileReturnPath(value);
  return guarded && destination !== "/account" ? `/account?returnTo=${encodeURIComponent(destination)}` : destination;
}
