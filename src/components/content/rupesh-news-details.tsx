import { ContentImage, type ContentSlots } from "./blocks";
import Image from "next/image";
import { ArticleText } from "./article-text";
import type { PublicArticle } from "@/lib/content/types";
import s from "./rupesh-news-details.module.css";

import { ArticleVisual as Visual } from "./article-visual";
import { HealthComparison, Milestones, RatingSignals, MapRotation } from "./article-visual-widgets";

export function rupeshNewsSlots(article: PublicArticle): ContentSlots {
  const slots: ContentSlots = { replace: {}, after: {} };
  article.body.forEach((block, index) => {
    if (block.type === "image" && !Object.hasOwn(slots.replace!, index)) {
      const media = article.media.find(item => item.id === block.mediaId);
      if (media) slots.replace![index] = <ContentImage media={media} creditMode="none" />;
    }
    if (block.type === "image" && block.mediaId.endsWith("-scene")) {
      const media = article.media.find(item => item.id === block.mediaId);
      const next = article.body[index + 1];
      if (media && next?.type === "paragraph") {
        slots.replace![index] = <div className={`${s.split} ${article.id.includes("MW4") || article.id.includes("RATING") ? s.reverse : ""}`}><ContentImage media={media} creditMode="none" /><p>{next.text.map((part, i) => <ArticleText key={i} text={part.text} />)}</p></div>;
        slots.replace![index + 1] = null;
      }
    }
    if (block.type === "image" && block.mediaId === "corrode-comparison") {
      const media = article.media.find(item => item.id === block.mediaId)!;
      slots.replace![index] = <div className={s.posterFrame}><Image src={media.src} width={media.width} height={media.height} alt={media.alt} className={s.rotationPoster} loading="lazy" unoptimized /></div>;
    }
    if (block.type !== "heading") return;
    if (block.id === "map-rating") slots.after![index + 1] = <Visual label="Riot’s published inputs" title="Four signals, one map rating"><RatingSignals /></Visual>;
    if (block.id === "map-pool") slots.after![index + 1] = <div className={s.posterFrame}><MapRotation /></div>;
    if (block.id === "maps-and-modes") slots.after![index + 1] = <div className={s.posterFrame}><Image src="/assets/news/rupesh-modern-warfare-4-launch/mw4-launch-maps.webp" width={1500} height={844} alt="Featured MW4 launch maps: Mumbai and Transit 213, both Core 6v6. Two of 20 Multiplayer maps at launch." className={s.rotationPoster} loading="lazy" unoptimized /></div>;
    if (block.id === "launch-patch") slots.after![index + 1] = <HealthComparison />;
    if (block.id === "live-versus-upcoming") slots.after![index + 2] = <Visual label="Different release milestones" title="From reveal to release"><Milestones /></Visual>;
    if (block.id === "safe-testing") slots.after![index + 1] = <Visual label="Keep the main world safe" title="Make room for an experiment"><Milestones backup /></Visual>;
  });
  return slots;
}
