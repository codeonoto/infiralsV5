import "server-only";
import type { ContentRecord } from "@/lib/content/schema";
import type { Block } from "@/lib/content/types";
export const paragraph = (text: string): Block => ({ type: "paragraph", text: [{ text }] });
export const step = (id: string, title: string, text: string): Block => ({ type: "step", id, title, text });
export const list = (...items: string[]): Block => ({ type: "list", ordered: false, items });
export const code = (language: string, text: string, caption: string): Block => ({ type: "code", language, text, caption });
export const source = (id: string, title: string, url: string, publisher: string, supports: string[], notes = "Read directly during C3. Publication/update date not established; recheck before release."): ContentRecord["sources"][number] => ({ id, title, url, publisher, publishedAt: null, accessedAt: "2026-10-19T11:33:40Z", primary: true, supports, verificationNotes: notes });
export function draft(id: string, topic: ContentRecord["topic"], slug: string, title: string, summary: string, prerequisites: string[], body: Block[], sources: ContentRecord["sources"], relatedIds: string[], disclosure: string): ContentRecord {
  return {
    id, topic, slug, canonicalPath: `/guides/${topic}/${slug}`, revision: 2, kind: "guide", format: "how-to",
    language: "en", audience: "beginner", region: "India-first; global readers welcome",
    title, summary, body, contributors: [], state: "draft",
    createdAt: "2026-10-19T11:33:40Z", reviewedAt: null, approvedAt: null, publishedAt: null, updatedAt: null, approval: null, release: null,
    sources, media: [], heroId: null, relatedIds, community: null,
    evidence: { status: "owner-evidence-needed", disclosure, testedVersions: [], lastVerifiedAt: null, reviewTrigger: "Before release, after software/policy changes, or when owner evidence arrives", claims: [] },
    guide: { prerequisites, outcome: summary, troubleshooting: "Use the symptom checks above. Record the exact version and first relevant error before changing another setting." },
    news: null, corrections: [], revisionHistory: [],
    checks: { claimsSupported: false, attributionComplete: false, mediaCleared: true, assistanceDisclosureApproved: false },
    withdrawal: null, pendingRevision: null,
    privateNotes: "C3 original AI-assisted draft. Human contributor identity/consent and public AI wording await owner confirmation. Exact-revision editorial review required; no release authorized. No procedural screenshots/media claimed. See docs/content/C3-DELIVERY.md.",
  };
}


