import Image from "next/image";
import { ArticleVideo } from "./article-video";
import { ImageCredit } from "./image-credit";
import { ArticleText } from "./article-text";
import { Fragment, type ReactNode } from "react";
import type { Block, ContentCard, PublicArticle, PublicMedia } from "@/lib/content/types";
import { formatContentDateTime } from "@/lib/content/format";
import { ContentCardView } from "./catalog";
import { CodeBlock } from "./code-block";
import { TeamText } from "./team-text";
import { articleSubheading } from "@/lib/content/headings";
import s from "../dev/content-c1/content-prototype.module.css";
import c from "./content.module.css";

export function ContentImage({ media, priority = false, creditMode = "caption",creditPlacement="image" }: { media: PublicMedia; priority?: boolean; creditMode?: "caption" | "info" | "none";creditPlacement?:"image"|"cover" }) {
  return <figure className={creditMode === "info" ? c.infoFigure : undefined}><picture>{media.mobileSrc && <source media="(max-width:600px)" srcSet={media.mobileSrc} />}<Image src={media.src} width={media.width} height={media.height} alt={media.alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} unoptimized /></picture>{creditMode !== "none" && (media.caption || media.credit) && (creditMode === "info" ? <ImageCredit caption={media.caption} credit={media.credit} placement={creditPlacement}/> : <figcaption>{media.caption} {media.credit}</figcaption>)}</figure>;
}
export type ContentSlots = { replace?: Partial<Record<number, ReactNode>>; after?: Partial<Record<number, ReactNode>> };
export function ContentBlocks({ article, slots, imageCreditMode="caption" }: { article: PublicArticle; slots?: ContentSlots;imageCreditMode?:"caption"|"info" }) {
  return article.body.map((block, index) => <Fragment key={index}>{slots?.replace && Object.hasOwn(slots.replace, index) ? slots.replace[index] : <ContentBlock block={block} article={article} imageCreditMode={imageCreditMode} />}{slots?.after?.[index]}</Fragment>);
}
function ContentBlock({ block: b, article,imageCreditMode }: { block: Block; article: PublicArticle;imageCreditMode:"caption"|"info" }) {
  const teams = article.kind === "news";
  const text = (value: string, fullName = false) => <TeamText text={value} enabled={teams} fullName={fullName} />;
  const prose = (value: string) => <ArticleText text={value} teams={teams} />;
  switch (b.type) {
    case "video": return <ArticleVideo videoId={b.videoId} title={b.title} />;
    case "paragraph": return <p>{b.text.map((t, i) => t.href ? <a key={i} href={t.href}>{prose(t.text)}</a> : <span key={i}>{prose(t.text)}</span>)}</p>;
    case "heading": return b.level === 2 ? <h2 id={b.id}>{article.kind === "news" && <span className={c.sectionNumber}>{article.body.filter(item => item.type === "heading" && item.level === 2).indexOf(b) + 1}.</span>}{text(b.title)}</h2> : <h3 id={b.id}>{text(articleSubheading(article, b).title)}</h3>;
    case "step": return <section id={b.id}><h2>{text(b.title)}</h2><p>{prose(b.text)}</p></section>;
    case "list": { const Tag = b.ordered ? "ol" : "ul"; return <Tag>{b.items.map((item, i) => <li key={i}>{prose(item)}</li>)}</Tag>; }
    case "code": return <CodeBlock caption={b.caption} language={b.language} text={b.text} />;
    case "image": { const media = article.media.find(m => m.id === b.mediaId); return media ? <ContentImage media={media} creditMode={imageCreditMode}/> : null; }
    case "callout": return <aside className={s.disclosure}><div><strong>{text(b.title)}</strong><p>{prose(b.text)}</p></div></aside>;
    case "table": return <div className={c.tablePanel}>{b.columns.length > 5 && <p className={c.tableHint}>Scroll across to see every column.</p>}<div className={c.dataTable} role="region" tabIndex={0} aria-label={b.caption + ", horizontally scrollable"}><table style={{ minWidth: Math.max(580, b.columns.length * 100) }}><caption>{b.caption}</caption><thead><tr>{b.columns.map((col, i) => <th scope="col" key={i}>{col}</th>)}</tr></thead><tbody>{b.rows.map((row, i) => <tr key={i} data-qualified={teams && row.includes("Qualified") ? "true" : undefined}>{row.map((value, j) => j === 0 ? <th scope="row" key={j}>{text(value)}</th> : <td key={j} data-column={b.columns[j]}>{text(value, teams && j === 1)}</td>)}</tr>)}</tbody></table></div></div>;
    case "source": { const source = article.sources.find(s => s.id === b.sourceId); return source ? <ul className={c.sourceList}><li><a href={source.url}>{source.title}</a> <span>({source.publisher})</span></li></ul> : null; }
  }
}
export function RelatedReading({ cards }: { cards: ContentCard[] }) {
  return cards.length ? <section id="related"><h2>Related reading</h2><div className={c.readingCards}>{cards.map(card => <ContentCardView key={card.id} card={card} />)}</div></section> : null;
}
export function ArticleReferences({ article, showRelated = true }: { article: PublicArticle; showRelated?: boolean }) {
  const teams = article.kind === "news";
  return <><section id="sources"><h2>Sources &amp; evidence</h2><p><ArticleText text={article.evidence.disclosure} teams={teams} /></p>{article.evidence.testedVersions.length > 0 && <p>Tested versions: <ArticleText text={article.evidence.testedVersions.join(", ")} /></p>}{article.evidence.lastVerifiedAt && <p className={c.verifiedDate}>Last verified: <time dateTime={article.evidence.lastVerifiedAt}>{formatContentDateTime(article.evidence.lastVerifiedAt)}</time></p>}<ul className={c.sourceList}>{article.sources.map((source, index) => <li id={`source-${index + 1}`} key={source.id}><span className={c.sourceNumber} aria-hidden="true">{index + 1}.</span><a href={source.url}><TeamText text={source.title} enabled={teams} /></a> <span>({source.publisher})</span></li>)}</ul></section>{article.corrections.length > 0 && <section id="corrections"><h2>Corrections</h2>{article.corrections.map((correction, i) => <div key={i}><time dateTime={correction.at}>{formatContentDateTime(correction.at)}</time><p><ArticleText text={correction.what} teams={teams} /></p><p><ArticleText text={correction.why} teams={teams} /></p><ul className={c.sourceList}>{correction.sourceIds.map(id => { const source = article.sources.find(s => s.id === id); return source ? <li key={id}><a href={source.url}>{source.title}</a></li> : null; })}</ul></div>)}</section>}{showRelated && <RelatedReading cards={article.related} />}{article.community && <p><a href={article.community.url}>{article.community.label}</a></p>}</>;
}
