import "server-only";
import { notFound } from "next/navigation";
import { contentRecords } from "@/content/editorial/records";
import { ContentArticle, ContentIndex } from "@/components/content/pages";
import { localContentAvailable, localContentPath } from "@/lib/dev/content-local-access";
import { topicLabels, type ContentTopic } from "@/lib/content/types";
import { draftReviewArticle } from "./draft-review";
import { newsBodySlots } from "./news-story-media";

// Reader presentation only; original revisions, evidence and release ledger are unchanged.
const readerText = (text: string) => text.replaceAll("for this draft", "during preparation").replaceAll("this draft", "this guide").replaceAll("Documentation-based draft.", "Documentation-based guide.");
export function localArticle(id: string) {
  const record = contentRecords.find(item => item.id === id);
  if (!record) notFound();
  const article = draftReviewArticle(record);
  return { ...article, path: record.canonicalPath,
    body: article.body.map(block => block.type === "step" ? { ...block, text: readerText(block.text) } : block.type === "paragraph" ? { ...block, text: block.text.map(part => ({ ...part, text: readerText(part.text) })) } : block),
    evidence: { ...article.evidence, disclosure: readerText(article.evidence.disclosure) },
    related: article.related.map(card => ({ ...card, path: contentRecords.find(item => item.id === card.id)!.canonicalPath })),
  };
}
export function LocalContentSite({ path, host }: { path: string; host: string }) {
  if (!localContentAvailable(host) || !localContentPath(path)) notFound();
  const record = contentRecords.find(item => item.canonicalPath === path);
  const parts = path.split("/").filter(Boolean);
  const kind = parts[0] === "guides" ? "guide" : "news";
  if (record) {
    const article = localArticle(record.id);
    return <ContentArticle article={article} bodySlots={newsBodySlots(article)} hideResultSummary={record.id === "N-ES-BMSD-2026"} breadcrumbs={[
      { label: kind === "guide" ? "Guides" : "News", href: "/" + parts[0] },
      { label: topicLabels[record.topic], href: "/" + parts[0] + "/" + record.topic },
      { label: article.title, href: path },
    ]} />;
  }
  return <ContentIndex kind={kind} topic={parts[1] as ContentTopic | undefined} newsAvailable cards={contentRecords.filter(item => item.kind === kind && (!parts[1] || item.topic === parts[1])).map(item => localArticle(item.id))} />;
}
