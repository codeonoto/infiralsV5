import {publicWorkspace, workspaceBlogs, workspaceCards} from "@/lib/content/published-workspace";
import {blogPosts} from "@/content/blog";
import {siteUrl} from "@/lib/metadata";

export const dynamic = "force-dynamic";

const escapeXml = (value: string) => value.replace(/[<>&'"]/g, character => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[character] ?? character));

type Item = { title: string; path: string; summary: string; date: string; kind: string; topic?: string };

function latest(items: Item[]) {
  return [...items]
    .filter(item => item.title && item.path && Number.isFinite(Date.parse(item.date)))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 60);
}

export async function GET() {
  const saved = await publicWorkspace();
  const items: Item[] = [
    ...workspaceCards(saved, "news").map(card => ({ title: card.title, path: card.path, summary: card.summary, date: card.publishedAt, kind: "News", topic: card.topicLabel ?? card.topic })),
    ...workspaceCards(saved, "guide").map(card => ({ title: card.title, path: card.path, summary: card.summary, date: card.publishedAt, kind: "Guide", topic: card.topicLabel ?? card.topic })),
    ...workspaceBlogs(saved).map(post => ({ title: post.title, path: `/blog/${post.slug}`, summary: post.excerpt, date: post.published, kind: "Blog", topic: post.topic })),
    ...blogPosts.map(post => ({ title: post.title, path: `/blog/${post.slug}`, summary: post.excerpt, date: post.published, kind: "Blog", topic: post.topic })),
  ];
  const unique = new Map<string, Item>();
  for (const item of latest(items)) if (!unique.has(item.path)) unique.set(item.path, item);
  const feedItems = [...unique.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const updated = feedItems[0]?.date ?? new Date().toISOString();
  const self = `${siteUrl}/feed.xml`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>INFIRALS</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Guides, gaming news and stories from INFIRALS.</description>
    <language>en</language>
    <lastBuildDate>${new Date(updated).toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(self)}" rel="self" type="application/rss+xml"/>
${feedItems.map(item => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(siteUrl + item.path)}</link>
      <guid isPermaLink="true">${escapeXml(siteUrl + item.path)}</guid>
      <pubDate>${new Date(item.date).toUTCString()}</pubDate>
      <description>${escapeXml(item.summary)}</description>
      <category>${escapeXml([item.kind, item.topic].filter(Boolean).join(" · "))}</category>
    </item>`).join("\n")}
  </channel>
</rss>`;
  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=300",
    },
  });
}
