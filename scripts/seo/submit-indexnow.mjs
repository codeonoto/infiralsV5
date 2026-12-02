import { indexNowKeyLocation, indexNowOrigin, indexNowUrls, submitIndexNow } from "../../src/lib/indexnow.mjs";

const args = process.argv.slice(2);
const submit = args.includes("--submit");
const paths = args.filter(arg => arg !== "--submit");
if (!paths.length || paths.some(path => !path.startsWith("/") && !path.startsWith("https://"))) {
  console.error("Usage: npm run seo:indexnow -- [--submit] /changed-path [/other-path]");
  process.exit(1);
}

try {
  const urls = indexNowUrls(paths);
  const sitemap = await fetch(`${indexNowOrigin}/sitemap.xml`, { signal: AbortSignal.timeout(10_000) });
  if (!sitemap.ok) throw new Error(`Sitemap returned HTTP ${sitemap.status}`);
  const sitemapUrls = new Set(Array.from((await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1]).href));

  for (const url of urls) {
    const response = await fetch(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(10_000) });
    const { status } = response;
    const location = response.headers.get("location");
    const redirect = (status === 301 || status === 308) && location && new URL(location, url).origin === indexNowOrigin;
    if (status !== 410 && !redirect && !(status === 200 && sitemapUrls.has(url))) {
      throw new Error(`Cannot submit ${url} (HTTP ${status}). Expected a sitemap page, a local permanent redirect or a retired page.`);
    }
    console.log(`${status} ${url}`);
  }

  if (submit) {
    const keyFile = await fetch(indexNowKeyLocation, { signal: AbortSignal.timeout(10_000) });
    const expectedKey = new URL(indexNowKeyLocation).pathname.slice(1, -4);
    if (!keyFile.ok || (await keyFile.text()).trim() !== expectedKey) {
      throw new Error("The IndexNow key file must be live before submitting URLs.");
    }
    console.log(`IndexNow accepted ${urls.length} URLs (HTTP ${await submitIndexNow(urls)}).`);
  } else {
    console.log("Checks passed. Add --submit to notify IndexNow.");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
