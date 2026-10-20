import "server-only";
import { notFound } from "next/navigation";
import { draftContentRecords as contentRecords } from "@/content/editorial/records";
import type { ContentRecord } from "@/lib/content/schema";
import type { ContentCard, PublicArticle } from "@/lib/content/types";
import { ContentArticle, ContentReviewIndex } from "@/components/content/pages";
import { newsBodySlots } from "./news-story-media";
import { assignedContributors } from "@/content/editorial/assignments";
import { approvedCover } from "@/content/editorial/covers";

export const draftReviewRoot = "/dev/content-c1/review";
const card = (r: ContentRecord): ContentCard => ({ id: r.id, kind: r.kind, format: r.format, topic: r.topic, path: `${draftReviewRoot}/${r.id}`, title: r.title, summary: r.summary, publishedAt: "", updatedAt: null, hero: approvedCover(r.id) });

// Local review DTO only. Owner-assigned names are not review or publication consent.
export function draftReviewArticle(r: ContentRecord): PublicArticle {
  return {
    ...card(r), body: r.body, contributors: assignedContributors(r.id), media: approvedCover(r.id) ? [approvedCover(r.id)!] : [],
    sources: r.sources.map(s => ({ id: s.id, title: s.title, url: s.url, publisher: s.publisher, publishedAt: s.publishedAt, accessedAt: s.accessedAt })),
    evidence: { status: r.evidence.status, disclosure: r.evidence.disclosure, testedVersions: r.evidence.testedVersions, lastVerifiedAt: r.evidence.lastVerifiedAt },
    corrections: [], related: r.relatedIds.flatMap(id => { const target = contentRecords.find(r => r.id === id); return target ? [card(target)] : []; }),
    community: null, guide: r.guide, news: r.news,
  };
}
export function DraftReview({ id, host }: { id?: string; host: string }) {
  if (process.env.NODE_ENV !== "development" || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host)) notFound();
  const record = id ? contentRecords.find(r => r.id === id) : undefined;
  if (id && !record) notFound();
  const article = record ? draftReviewArticle(record) : undefined;
  return <>{record && article ? <ContentArticle article={article} bodySlots={newsBodySlots(article)} hideResultSummary={record.id === "N-ES-BMSD-2026"} previewRoundups={record.kind === "news"} breadcrumbs={[{ label: "Private drafts", href: draftReviewRoot }, { label: record.title, href: `${draftReviewRoot}/${record.id}` }]} /> : <ContentReviewIndex cards={contentRecords.map(card)} />}</>;
}
