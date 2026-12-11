import "server-only";
import { createHash } from "node:crypto";
import type { ContentRecord } from "./schema";
import { contentTopics, topicLabels, type Block, type ContentCard, type ContentKind, type PublicArticle } from "./types";

const reserved = new Set([...contentTopics, "all", "search", "feed", "rss", "page", "tag", "tags", "category", "categories", "archive", "new", "edit", "preview", "api", "index"]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function isHttps(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}
const assetPath = (value: string) => /^\/assets\/[a-zA-Z0-9/_-]+\.(webp|png|jpg|jpeg|avif|svg)$/.test(value) && !value.includes("..");
const validDate = (value: string | null, now: number) => !!value && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)) && Date.parse(value) <= now;

/** Binds every editorial/public field, including evidence and rights, to the decision. */
export function contentFingerprint(record: ContentRecord) {
  const { id, revision, kind, format, topic, slug, canonicalPath, language, audience, region, title, summary, body, contributors, sources, media, heroId, relatedIds, community, evidence, guide, news, corrections, revisionHistory, checks, aliases } = record;
  return createHash("sha256").update(JSON.stringify({ ...(record.coverageDate ? { coverageDate: record.coverageDate, shortTitle: record.shortTitle, shortSummary: record.shortSummary } : {}), id, revision, kind, format, topic, slug, canonicalPath, language, audience, region, title, summary, body, contributors, sources, media, heroId, relatedIds, community, evidence, guide, news, corrections, revisionHistory, checks, aliases })).digest("hex");
}

export function recordErrors(record: ContentRecord, records: readonly ContentRecord[], now = Date.now()): string[] {
  const errors: string[] = [];
  const fail = (condition: unknown, message: string) => { if (!condition) errors.push(`${record.id}: ${message}`); };
  fail(!!record.id && Number.isInteger(record.revision) && record.revision > 0, "invalid identity/revision");
  fail(["draft", "review", "approved", "published", "correction", "withdrawn"].includes(record.state), "invalid state");
  fail(contentTopics.includes(record.topic) && slugPattern.test(record.slug) && !reserved.has(record.slug), "unsafe/reserved topic or slug");
  fail(record.kind === "guide" || record.kind === "news", "invalid kind");
  fail(record.canonicalPath === `/${record.kind === "guide" ? "guides" : "news"}/${record.topic}/${record.slug}`, "canonical mismatch");
  for (const alias of record.aliases ?? []) {
    const parts = alias.path.split("/");
    fail(parts.length === 4 && parts[1] === (record.kind === "guide" ? "guides" : "news") && contentTopics.includes(parts[2] as typeof record.topic) && slugPattern.test(parts[3]) && !reserved.has(parts[3]) && alias.decisionRef.trim(), "invalid alias/decision");
  }
  fail(record.kind === "guide" ? ["how-to", "checklist"].includes(record.format) : ["story", "weekly-roundup"].includes(record.format), "invalid format");
  fail(new Set(record.relatedIds).size === record.relatedIds.length && record.relatedIds.every(id => id !== record.id && records.some(other => other.id === id)), "invalid related reference");
  const ids = record.body.flatMap(block => block.type === "heading" || block.type === "step" ? [block.id] : []);
  fail(new Set(ids).size === ids.length && ids.every(id => slugPattern.test(id) && !["sources", "corrections", "related"].includes(id)), "invalid/duplicate heading ID");
  fail(new Set(record.sources.map(s => s.id)).size === record.sources.length && new Set(record.media.map(m => m.id)).size === record.media.length, "duplicate source/media ID");
  for (const block of record.body) {
    fail(["paragraph", "heading", "list", "step", "code", "image", "video", "callout", "table", "source"].includes(block.type), "unknown block");
    if (block.type === "paragraph") fail(block.text.every(text => !text.href || isHttps(text.href)), "unsafe prose link");
    if (block.type === "source") fail(record.sources.some(source => source.id === block.sourceId), "unknown source block");
    if (block.type === "image") fail(record.media.some(media => media.id === block.mediaId), "unknown image block");
    if (block.type === "table") fail(block.columns.length && block.rows.every(row => row.length === block.columns.length), "invalid table");
  }
  fail(!record.heroId || record.media.some(media => media.id === record.heroId), "unknown hero");
  for (const date of [record.createdAt, record.reviewedAt, record.approvedAt, record.publishedAt, record.updatedAt]) fail(date === null || validDate(date, now), "invalid/future action date");
  if (record.state === "withdrawn") {
    fail(validDate(record.publishedAt, now) && record.withdrawal && validDate(record.withdrawal.at, now) && record.withdrawal.actor && record.withdrawal.reason && record.withdrawal.publicReason, "withdrawal requires former publication and safe notice");
  }
  if (!["published", "correction"].includes(record.state)) return errors;
  fail(record.language === "en" && record.audience === "beginner" && record.region.trim(), "missing audience/region");
  fail(record.title.trim() && record.summary.trim() && record.body.length && ids.length, "empty article/heading");
  fail(record.contributors.length && record.contributors.every(c => c.name.trim() && !/\bTBD\b/i.test(c.name) && c.consent && c.identityRef.trim() && (!c.profile || isHttps(c.profile))), "missing real consented contributor");
  fail(validDate(record.createdAt, now) && validDate(record.reviewedAt, now) && validDate(record.approvedAt, now) && validDate(record.publishedAt, now), "missing actual dates");
  fail(Date.parse(record.createdAt!) <= Date.parse(record.reviewedAt!) && Date.parse(record.reviewedAt!) <= Date.parse(record.approvedAt!) && Date.parse(record.approvedAt!) <= Date.parse(record.updatedAt ?? record.publishedAt!), "action date order");
  const fingerprint = contentFingerprint(record);
  const approval = record.approval;
  fail(approval && approval.revision === record.revision && approval.fingerprint === fingerprint && approval.actor && approval.reference && approval.at === record.approvedAt && (record.kind === "news" || approval.role === "owner"), "missing exact editorial approval");
  const release = record.release;
  fail(release && release.revision === record.revision && release.fingerprint === fingerprint && release.actor && release.reference && validDate(release.at, now) && release.at === (record.updatedAt ?? record.publishedAt) && release.originalPublishedAt === record.publishedAt, "missing separate release authorization/original publication");
  fail(record.checks.claimsSupported === true && record.checks.attributionComplete === true && record.checks.mediaCleared === true && record.checks.assistanceDisclosureApproved === true, "incomplete factual/attribution/rights/disclosure review");
  fail(record.sources.length && record.sources.every(s => s.title.trim() && s.publisher.trim() && isHttps(s.url) && validDate(s.accessedAt, now) && (s.publishedAt === null || validDate(s.publishedAt, now)) && s.supports.length && s.verificationNotes.trim()), "missing source support");
  fail(record.evidence.disclosure.trim() && record.evidence.status !== "owner-evidence-needed" && record.evidence.reviewTrigger.trim(), "missing evidence disclosure");
  if (record.evidence.status === "tested") fail(record.evidence.testedVersions.length && validDate(record.evidence.lastVerifiedAt, now) && record.evidence.claims.length && record.evidence.claims.every(e => e.claim && e.procedure && e.environment && e.tester && validDate(e.performedAt, now) && e.result && e.artifact && e.limitations), "incomplete test evidence");
  fail(record.media.every(m => assetPath(m.src) && (!m.mobileSrc || assetPath(m.mobileSrc)) && (m.decorative || m.alt.trim()) && m.width > 0 && m.height > 0 && m.rights.trim() && m.permissionRef.trim() && m.credit.trim() && m.redacted), "uncleared media");
  fail(!record.community || (isHttps(record.community.url) && record.community.label && record.community.relevance && validDate(record.community.checkedAt, now)), "unchecked community link");
  if (record.kind === "guide") fail(record.guide && record.guide.outcome.trim() && record.guide.prerequisites.length && record.guide.troubleshooting.trim() && record.news === null, "missing guide scope");
  if (record.kind === "news") {
    const n = record.news;
    fail(n && record.guide === null && n.event && n.region && n.timezone && n.status && n.uncertainty && validDate(n.factsAsOf, now) && record.sources.some(s => s.primary), "missing news facts/primary support");
    if (n) fail((n.eventStart === null || validDate(n.eventStart, Infinity)) && (n.eventEnd === null || validDate(n.eventEnd, Infinity)) && (!n.eventStart || !n.eventEnd || Date.parse(n.eventStart) <= Date.parse(n.eventEnd)), "invalid event dates");
    if (n && record.format === "weekly-roundup") fail(n.period && validDate(n.period.start, now) && validDate(n.period.end, now) && Date.parse(n.period.start) <= Date.parse(n.period.end) && Date.parse(n.period.end) <= Date.parse(n.factsAsOf) && record.slug === `weekly-esports-roundup-${n.period.end.slice(0, 10)}` && record.topic === "esports" && n.results.length && n.results.every(result => result.game && result.organizer && result.event && result.outcome && record.sources.some(s => s.id === result.sourceId && s.primary)), "invalid roundup period/results");
  }
  fail(!record.updatedAt || Date.parse(record.updatedAt) >= Date.parse(record.publishedAt!), "updated before publication");
  fail(record.revisionHistory.every(h => Number.isInteger(h.from) && h.to > h.from && h.to <= record.revision && validDate(h.at, now) && h.actor && h.reason), "invalid revision history");
  fail(record.corrections.every(c => validDate(c.at, now) && c.what && c.why && c.actor && c.before && c.after && c.sourceIds.length && c.sourceIds.every(id => record.sources.some(s => s.id === id))), "invalid correction");
  fail(!record.revisionHistory.some(h => h.material) || (!!record.updatedAt && record.corrections.length > 0), "material revision needs public correction");
  return errors;
}

/** Explicit nested allowlist; never spread an internal record into an RSC/client prop. */
function mediaProjection(m: ContentRecord["media"][number]) {
  return { id: m.id, src: m.src, mobileSrc: m.mobileSrc, alt: m.alt, caption: m.caption, credit: m.credit === "INFIRALS · AI-assisted illustration" ? "" : m.credit, width: m.width, height: m.height };
}
function card(record: ContentRecord): ContentCard {
  const hero = record.media.find(m => m.id === record.heroId);
  return { id: record.id, kind: record.kind, format: record.format, topic: record.topic, path: record.canonicalPath, title: record.title, summary: record.summary, ...(record.coverageDate ? { coverageDate: record.coverageDate, shortTitle: record.shortTitle, shortSummary: record.shortSummary } : {}), publishedAt: record.publishedAt!, updatedAt: record.updatedAt, hero: hero ? mediaProjection(hero) : null };
}
function blockProjection(b: Block): Block {
  switch (b.type) {
    case "video": return { type:b.type, provider:b.provider, videoId:b.videoId, title:b.title };
    case "paragraph": return { type: b.type, text: b.text.map(t => ({ text: t.text, ...(t.href ? { href: t.href } : {}) })) };
    case "heading": return { type: b.type, id: b.id, title: b.title, level: b.level };
    case "step": return { type: b.type, id: b.id, title: b.title, text: b.text };
    case "list": return { type: b.type, ordered: b.ordered, items: b.items.map(String) };
    case "code": return { type: b.type, language: b.language, text: b.text, caption: b.caption };
    case "image": return { type: b.type, mediaId: b.mediaId };
    case "callout": return { type: b.type, title: b.title, text: b.text };
    case "table": return { type: b.type, caption: b.caption, columns: b.columns.map(String), rows: b.rows.map(row => row.map(String)) };
    case "source": return { type: b.type, sourceId: b.sourceId };
  }
}
export function createPublicRegistry(records: readonly ContentRecord[], now = Date.now()) {
  const errors = records.flatMap(r => recordErrors(r, records, now));
  if (new Set(records.map(r => r.id)).size !== records.length) errors.push("duplicate content ID");
  if (new Set(records.map(r => r.canonicalPath)).size !== records.length) errors.push("duplicate canonical path");
  const reservedPaths = records.flatMap(r => [r.canonicalPath, ...(r.aliases ?? []).map(a => a.path)]);
  if (new Set(reservedPaths).size !== reservedPaths.length) errors.push("duplicate path/alias reservation");
  if (errors.length) throw new Error(`Invalid content registry:\n${errors.join("\n")}`);
  const eligible = records.filter(r => ["published", "correction"].includes(r.state));
  const articles: PublicArticle[] = eligible.map(r => ({
    ...card(r), body: r.body.map(blockProjection),
    contributors: r.contributors.map(c => ({ name: c.name, role: c.role, profile: c.profile })),
    sources: r.sources.map(s => ({ id: s.id, title: s.title, url: s.url, publisher: s.publisher, publishedAt: s.publishedAt, accessedAt: s.accessedAt })),
    media: r.media.map(mediaProjection),
    evidence: { status: r.evidence.status, disclosure: r.evidence.disclosure, testedVersions: r.evidence.testedVersions.map(String), lastVerifiedAt: r.evidence.lastVerifiedAt },
    corrections: r.corrections.map(c => ({ at: c.at, what: c.what, why: c.why, sourceIds: c.sourceIds.map(String) })),
    related: r.relatedIds.flatMap(id => { const target = eligible.find(r => r.id === id); return target ? [card(target)] : []; }),
    community: r.community ? { label: r.community.label, url: r.community.url } : null,
    guide: r.guide ? { prerequisites: r.guide.prerequisites.map(String), outcome: r.guide.outcome, troubleshooting: r.guide.troubleshooting } : null,
    news: r.news ? { event: r.news.event, region: r.news.region, eventStart: r.news.eventStart, eventEnd: r.news.eventEnd, timezone: r.news.timezone, status: r.news.status, factsAsOf: r.news.factsAsOf, uncertainty: r.news.uncertainty, period: r.news.period ? { start: r.news.period.start, end: r.news.period.end } : null, results: r.news.results.map(result => ({ game: result.game, organizer: result.organizer, event: result.event, outcome: result.outcome, sourceId: result.sourceId })) } : null,
  }));
  const list = (kind: ContentKind, topic?: string) => articles.filter(a => a.kind === kind && (!topic || a.topic === topic)).sort((a, b) => Date.parse(b.updatedAt ?? b.publishedAt) - Date.parse(a.updatedAt ?? a.publishedAt) || a.id.localeCompare(b.id));
  const paths = (["guide", "news"] as const).flatMap(kind => list(kind).length ? [`/${kind === "guide" ? "guides" : "news"}`, ...contentTopics.filter(topic => list(kind, topic).length).map(topic => `/${kind === "guide" ? "guides" : "news"}/${topic}`), ...list(kind).map(a => a.path)] : []);
  return {
    list, paths,
    cards: (kind: ContentKind, topic?: string) => list(kind, topic).map(a => card(eligible.find(r => r.id === a.id)!)),
    find: (path: string) => articles.find(a => a.path === path),
    navigation: {
      guides: list("guide").length > 0,
      news: list("news").length > 0,
      ...(list("guide", "minecraft").length > 0 ? { minecraftGuides: true } : {}),
    },
    breadcrumbs: (a: ContentCard) => [{ label: a.kind === "guide" ? "Guides" : "News", href: a.kind === "guide" ? "/guides" : "/news" }, { label: topicLabels[a.topic], href: `/${a.kind === "guide" ? "guides" : "news"}/${a.topic}` }, { label: a.title, href: a.path }],
    redirect: (path: string) => eligible.find(r => r.aliases?.some(a => a.path === path))?.canonicalPath ?? null,
    withdrawn: (path: string) => { const r = records.find(r => (r.canonicalPath === path || r.aliases?.some(a => a.path === path)) && r.state === "withdrawn"); return r?.withdrawal ? { reason: r.withdrawal.publicReason, at: r.withdrawal.at } : null; },
  };
}
