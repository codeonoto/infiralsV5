import "server-only";
import type { ContentRecord } from "@/lib/content/schema";
import { contentFingerprint, createPublicRegistry } from "@/lib/content/policy";
import type { ContentKind, ContentTopic, PublicArticle } from "@/lib/content/types";

/** Synthetic scenarios, imported only behind the existing development/loopback guard. */
export function fixtureRecord(id = "C2-SYNTHETIC", kind: ContentKind = "guide", topic: ContentTopic = "minecraft"): ContentRecord {
  const at = "2020-01-06T12:00:00Z";
  const r: ContentRecord = {
    id, revision: 1, kind, topic, format: kind === "guide" ? "how-to" : "story", slug: id.toLowerCase(), canonicalPath: `/${kind === "guide" ? "guides" : "news"}/${topic}/${id.toLowerCase()}`,
    language: "en", audience: "beginner", region: "Synthetic test scenario",
    title: "Synthetic C2 fixture: a deliberately long title for checking wrapping across narrow screens", summary: "Development fixture only. No guide, event, contributor, result or publication is real.",
    body: [
      { type: "heading", id: "fixture-introduction", title: "Synthetic layout example", level: 2 },
      { type: "paragraph", text: [{ text: "This isolated example exercises the renderer. It contains no instructions or reporting. " }, { text: "Source link sample", href: "https://example.com/" }] },
      { type: "heading", id: "fixture-details", title: "A smaller heading", level: 3 },
      { type: "list", ordered: false, items: ["Synthetic first item", "Synthetic second item"] },
      { type: "list", ordered: true, items: ["Ordered example", "Second example"] },
      { type: "step", id: "fixture-step", title: "Synthetic step", text: "Layout text only. No procedure was performed." },
      { type: "code", language: "text", caption: "Non-executable overflow sample", text: "# synthetic-layout-only\n" + "long-synthetic-sample/".repeat(18) },
      { type: "image", mediaId: "fixture-image" },
      { type: "callout", title: "Development only", text: "No claims have been researched or tested." },
      { type: "table", caption: "Synthetic overflow table", columns: ["Example field", "Example value", "Example context"], rows: [["Long fixture label", "synthetic-value-".repeat(12), "No reported results"]] },
      { type: "source", sourceId: "fixture-source" },
    ],
    contributors: [{ name: "Synthetic fixture identity", role: "writer", profile: null, consent: true, identityRef: "test-only identity; not a person" }],
    state: "published", createdAt: at, reviewedAt: at, approvedAt: at, publishedAt: at, updatedAt: null, approval: null, release: null,
    sources: [{ id: "fixture-source", title: "Synthetic source placeholder", url: "https://example.com/", publisher: "Test fixture", publishedAt: null, accessedAt: at, primary: true, supports: ["fixture-introduction"], verificationNotes: "SYNTHETIC PRIVATE SOURCE NOTES" }],
    media: [{ id: "fixture-image", src: "/assets/brand/infirals-icon.png", mobileSrc: null, width: 512, height: 512, alt: "INFIRALS brand icon used as an isolated image layout sample", caption: "Development image sample", credit: "INFIRALS", rights: "Owner-supplied branding", permissionRef: "test-only permission record", decorative: false, capturedAt: null, redacted: true, evidenceId: null }], heroId: "fixture-image", relatedIds: [], community: null,
    evidence: { status: "documentation-only", disclosure: "Synthetic renderer evidence only. No software or news claim was tested or verified.", testedVersions: [], lastVerifiedAt: null, reviewTrigger: "Synthetic scenario", claims: [] },
    guide: kind === "guide" ? { prerequisites: ["Isolated preview"], outcome: "Exercise a template only.", troubleshooting: "Synthetic layout text; no support procedure." } : null,
    news: kind === "news" ? { event: "Synthetic event layout, no real event", region: "Synthetic region", eventStart: null, eventEnd: null, timezone: "Asia/Kolkata", status: "Synthetic scenario", factsAsOf: at, uncertainty: "No actual reporting.", period: null, results: [] } : null,
    corrections: [], revisionHistory: [], checks: { claimsSupported: true, attributionComplete: true, mediaCleared: true, assistanceDisclosureApproved: true }, withdrawal: null, pendingRevision: null,
    privateNotes: "SYNTHETIC PRIVATE REVIEW NOTES",
  };
  return sealFixture(r);
}
export function sealFixture(r: ContentRecord): ContentRecord {
  const fingerprint = contentFingerprint(r);
  r.approval = { revision: r.revision, fingerprint, actor: "Synthetic owner", role: "owner", at: r.approvedAt!, reference: "test-only editorial approval" };
  r.release = { revision: r.revision, fingerprint, actor: "Synthetic release", at: r.updatedAt ?? r.publishedAt!, reference: "test-only release authorization", originalPublishedAt: r.publishedAt! };
  return r;
}
export function fixtureRegistry() {
  const guide = fixtureRecord();
  const creator = fixtureRecord("C2-CREATOR", "guide", "creator");
  const esports = fixtureRecord("C2-ESPORTS", "guide", "esports");
  guide.relatedIds = [creator.id];
  const story = fixtureRecord("C2-STORY", "news", "minecraft");
  const creatorStory = fixtureRecord("C2-CREATOR-STORY", "news", "creator");
  const roundup = fixtureRecord("C2-ROUNDUP", "news", "esports");
  roundup.format = "weekly-roundup";
  roundup.slug = "weekly-esports-roundup-2020-01-05";
  roundup.canonicalPath = `/news/esports/${roundup.slug}`;
  roundup.news!.period = { start: "2019-12-30T00:00:00Z", end: "2020-01-05T18:29:59Z" };
  roundup.news!.results = [{ game: "Synthetic game", organizer: "Synthetic organizer", event: "Synthetic fixture", outcome: "No actual result", sourceId: "fixture-source" }];
  const corrected = fixtureRecord("C2-CORRECTION");
  corrected.revision = 2; corrected.updatedAt = "2020-01-07T12:00:00Z";
  corrected.corrections = [{ at: corrected.updatedAt, what: "Synthetic correction note.", why: "Exercise the correction renderer.", sourceIds: ["fixture-source"], actor: "Synthetic editor", before: "Fixture before", after: "Fixture after" }];
  corrected.revisionHistory = [{ from: 1, to: 2, at: corrected.updatedAt, reason: "Fixture correction", actor: "Synthetic editor", material: true }];
  return createPublicRegistry([guide, creator, esports, story, creatorStory, roundup, corrected].map(sealFixture));
}
export const previewRoot = "/dev/content-c1/foundation";
export function previewArticle(article: PublicArticle): PublicArticle {
  const media = article.media.map(m => ({ ...m, src: "/dev/content-c1/artwork/hero-desktop", mobileSrc: "/dev/content-c1/artwork/hero-mobile", width: 1920, height: 720, alt: "Original illustrated block-built world, development layout sample", credit: "INFIRALS original C1 illustration" }));
  return { ...article, path: previewRoot + article.path, hero: media[0] ?? null, media, related: article.related.map(c => ({ ...c, path: previewRoot + c.path })) };
}
