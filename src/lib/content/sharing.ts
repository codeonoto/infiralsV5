// Only canonical public article paths can be shared; never send local review URLs.
export function canonicalArticleUrl(path: string) {
  if (!/^\/(?:blog\/[a-z0-9-]+|(?:guides|news)\/(?:minecraft|creator|esports)\/[a-z0-9-]+)$/.test(path)) return null;
  return "https://infirals.in" + path;
}
