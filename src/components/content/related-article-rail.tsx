import type {CSSProperties} from "react";
import Link from "next/link";
import Image from "next/image";
import { topicLabels, type ContentCard, type ContentTopic, type PublicMedia } from "@/lib/content/types";
import { compactArticleCopy } from "@/lib/content/related-copy";
import h from "../dev/content-c1/guides-home.module.css";
import c from "./content.module.css";
import theme from "./themes.module.css";
import s from "./related-article-rail.module.css";

type RelatedItem = Pick<ContentCard, "id" | "path" | "title" | "summary" | "shortTitle" | "shortSummary" | "topicLabel" | "accent" | "relatedStyle"> & { topic?: string; kind?: string; hero?: PublicMedia | null; label?: string };

export function RelatedArticleRail({ cards, className = "" }: { cards: RelatedItem[]; className?: string }) {
  if (!cards.length) return null;
  return <aside id="related" className={`${className} ${s.rail}`} aria-label="Related posts">
    <h2>Related posts</h2>
    <ul>{cards.map(card => <li className={`${h.card} ${c.topicCard} ${theme.theme} ${s.card}`} data-topic={card.topic ?? "games"} data-article-id={card.id} key={card.id} style={card.accent?{"--content-accent":card.accent} as CSSProperties:undefined}>
      <div className={h.cardBand}><span>{card.topicLabel??topicLabels[card.topic as ContentTopic] ?? card.topic ?? "Games"}</span><span>{card.label ?? (card.kind === "guide" ? "Guide" : "News")}</span></div>
      <Link href={card.path} className={`${h.cardFace} ${s.cardLink}`} aria-label={card.title}>{card.hero && <div className={`${h.cardMedia} ${c.coverMedia}`} aria-hidden="true"><Image src={card.hero.src} width={card.hero.width} height={card.hero.height} alt="" loading="lazy" unoptimized style={card.relatedStyle}/></div>}<div className={h.cardCopy}><h3>{card.shortTitle ?? compactArticleCopy(card.title, 52)}</h3><p>{compactArticleCopy(card.shortSummary ?? card.summary, 82)}</p></div></Link>
    </li>)}</ul>
  </aside>;
}
