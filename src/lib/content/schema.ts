import type { Block, ContentFormat, ContentKind, ContentTopic, PublicCorrection, PublicMedia, PublicSource, PublicArticle } from "./types";

export type Approval = { revision: number; fingerprint: string; actor: string; role: "owner" | "delegated-editor"; at: string; reference: string };
export type ContentRecord = {
  id: string; revision: number; kind: ContentKind; format: ContentFormat; topic: ContentTopic; slug: string; canonicalPath: string;
  language: "en"; audience: "beginner"; region: string;
  title: string; summary: string; body: Block[];
  coverageDate?: string; shortTitle?: string; shortSummary?: string;
  contributors: { name: string; role: "writer" | "researcher" | "tester" | "editor"; profile: string | null; consent: boolean; identityRef: string }[];
  state: "draft" | "review" | "approved" | "published" | "correction" | "withdrawn";
  createdAt: string | null; reviewedAt: string | null; approvedAt: string | null; publishedAt: string | null; updatedAt: string | null;
  approval: Approval | null;
  release: { revision: number; fingerprint: string; actor: string; at: string; reference: string; originalPublishedAt: string } | null;
  sources: (PublicSource & { primary: boolean; supports: string[]; verificationNotes: string })[];
  media: (PublicMedia & { rights: string; permissionRef: string; decorative: boolean; capturedAt: string | null; redacted: boolean; evidenceId: string | null })[];
  heroId: string | null; relatedIds: string[];
  community: { label: string; url: string; relevance: string; checkedAt: string } | null;
  evidence: { status: "tested" | "documentation-only" | "owner-evidence-needed" | "not-applicable"; disclosure: string; testedVersions: string[]; lastVerifiedAt: string | null; reviewTrigger: string; claims: { claim: string; procedure: string; environment: string; tester: string; performedAt: string | null; result: string; artifact: string | null; limitations: string }[] };
  guide: PublicArticle["guide"];
  news: PublicArticle["news"];
  corrections: (PublicCorrection & { actor: string; before: string; after: string })[];
  revisionHistory: { from: number; to: number; at: string; reason: string; actor: string; material: boolean }[];
  checks: { claimsSupported: boolean; attributionComplete: boolean; mediaCleared: boolean; assistanceDisclosureApproved: boolean };
  withdrawal: { at: string; actor: string; reason: string; publicReason: string } | null;
  /** A correction candidate never replaces the approved public body before release. */
  pendingRevision: { revision: number; body: Block[]; notes: string } | null;
  privateNotes: string;
  aliases?: { path: string; decisionRef: string }[];
};
