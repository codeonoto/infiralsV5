import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentArticle, ContentIndex } from "@/components/content/pages";
import { contentTopics, type ContentTopic } from "@/lib/content/types";
import { fixtureRegistry, previewArticle, previewRoot } from "./fixtures";

export function FoundationPreview({ segments }: { segments: string[] }) {
  const registry = fixtureRegistry();
  const path = "/" + (segments.length ? segments.join("/") : "guides");
  const article = registry.find(path);
  const parts = path.split("/").filter(Boolean);
  const kind = parts[0] === "guides" ? "guide" : parts[0] === "news" ? "news" : null;
  if (!kind || (!article && !registry.paths.includes(path))) notFound();
  const cards = registry.cards(kind, parts[1]).map(card => ({ ...card, path: previewRoot + card.path, hero: previewArticle(registry.find(card.path)!).hero }));
  return <><aside role="note" style={{ padding: "18px 24px", background: "#faf2c9", color: "#28323c", fontFamily: "Arial, sans-serif" }}><strong>C2 isolated synthetic fixtures. Nothing here is published.</strong><nav aria-label="C2 fixture views" style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 12 }}><Link href={`${previewRoot}/guides`}>Guide directory</Link>{contentTopics.map(t => <Link key={t} href={`${previewRoot}/guides/${t}`}>{t}</Link>)}<Link href={`${previewRoot}/news`}>News</Link><Link href={`${previewRoot}/news/minecraft/c2-story`}>Story</Link><Link href={`${previewRoot}/news/esports/weekly-esports-roundup-2020-01-05`}>Roundup</Link><Link href={`${previewRoot}/guides/minecraft/c2-correction`}>Correction</Link><Link href="/dev/content-c1/guides">Approved C1 layouts</Link></nav></aside>{article ? <ContentArticle article={previewArticle(article)} breadcrumbs={registry.breadcrumbs(article).map(b => ({ ...b, href: previewRoot + b.href }))} /> : <ContentIndex linkPrefix={previewRoot} kind={kind} topic={parts[1] as ContentTopic | undefined} cards={cards} />}</>;
}
