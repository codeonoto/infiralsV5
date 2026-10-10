import fs from "node:fs";

const root = ".next/server/app";
const pages = [];
function scan(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}/${item.name}`;
    if (item.isDirectory()) scan(path);
    else if (path.endsWith(".html") && !item.name.startsWith("_")) pages.push(path);
  }
}
scan(root);
const base = process.env.AUDIT_BASE_URL || "http://localhost:3010";
const routes = [];
const assets = new Set();
const anchors = [];
for (const file of pages) {
  const path = file.slice(root.length, -5).replace("/index", "/");
  const response = await fetch(`${base}${path}`);
  const html = await response.text();
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assets.add(match[1]);
  for (const match of html.matchAll(/href="(\/[^"?#]*#[^"]+)"/g)) anchors.push({ from: path, href: match[1] });
  routes.push({ path, status: response.status, canonical: html.match(/rel="canonical" href="([^"]+)/)?.[1], sharing: html.includes('property="og:url"') });
}
const missingAssets = [];
for (const asset of assets) {
  const response = await fetch(`${base}${asset}`, { method: "HEAD" });
  if (!response.ok) missingAssets.push({ asset, status: response.status });
}
const savedHtml = new Map();
const brokenAnchors = [];
for (const anchor of anchors) {
  const [path, id] = anchor.href.split("#");
  if (!savedHtml.has(path)) savedHtml.set(path, await (await fetch(`${base}${path}`)).text());
  if (!savedHtml.get(path).includes(`id="${id}"`)) brokenAnchors.push(anchor);
}
const other = [];
for (const path of ["/sitemap.xml", "/robots.txt", "/does-not-exist", "/dashboard", "/api/creators/unknown/stats"]) {
  const response = await fetch(`${base}${path}`);
  other.push({ path, status: response.status });
}
const report = { base, routes, assetsChecked: assets.size, missingAssets, brokenAnchors, other };
fs.mkdirSync("docs/launch", { recursive: true });
fs.writeFileSync("docs/launch/local-audit.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (routes.some(route => route.status !== 200 || !route.canonical || !route.sharing) || missingAssets.length || brokenAnchors.length) process.exitCode = 1;
