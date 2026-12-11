import { DomUtils, parseDocument } from "htmlparser2";

function namedChildren(node, name) {
  return DomUtils.getChildren(node).filter(child => DomUtils.isTag(child) && child.name === name);
}

function locations(root, entryName, origin) {
  return namedChildren(root, entryName).flatMap(entry => {
    const loc = namedChildren(entry, "loc")[0];
    if (!loc) return [];
    const url = new URL(DomUtils.textContent(loc).trim());
    if (url.origin !== origin) throw new Error(`Unexpected sitemap host: ${url.origin}`);
    return [url];
  });
}

/** Read both a flat sitemap and its replacement index during rollout. */
export async function readSitemapUrls(base, { request = globalThis.fetch, origin = new URL(base).origin } = {}) {
  async function readXml(path) {
    const response = await request(new URL(path, base).href, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Sitemap ${path} returned HTTP ${response.status}`);
    return parseDocument(await response.text(), { xmlMode: true });
  }

  const root = await readXml("/sitemap.xml");
  const flat = namedChildren(root, "urlset")[0];
  if (flat) return new Set(locations(flat, "url", origin).map(url => url.href));

  const index = namedChildren(root, "sitemapindex")[0];
  if (!index) throw new Error("Expected a sitemap index or URL set.");
  const children = locations(index, "sitemap", origin);
  const entries = await Promise.all(children.map(async url => {
    const child = namedChildren(await readXml(url.pathname + url.search), "urlset")[0];
    if (!child) throw new Error(`Expected a URL set at ${url.pathname}`);
    return locations(child, "url", origin).map(entry => entry.href);
  }));
  return new Set(entries.flat());
}
