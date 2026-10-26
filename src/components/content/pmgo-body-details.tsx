import type { PublicArticle } from "@/lib/content/types";
import standings from "@/content/editorial/pmgo-standings.json";
import { ContentImage, type ContentSlots } from "./blocks";
import s from "./pmgo-body-details.module.css";
import { optimizedPosterSource } from "@/lib/content/optimized-media";

export function pmgoBodySlots(article: PublicArticle): ContentSlots {
  const day = standings.days.find(item => article.id.includes(`DAY${item.day}-`));
  const replace: NonNullable<ContentSlots["replace"]> = {};
  article.body.forEach((block, index) => {
    if (block.type !== "image" || !block.mediaId.startsWith("diagram-")) return;
    const media = article.media.find(item => item.id === block.mediaId);
    if (media) replace[index] = <ContentImage media={{ ...media, src: optimizedPosterSource(media.src), caption: "", credit: "" }} />;
  });
  if (!day) return { replace };
  const index = article.body.findIndex(block => block.type === "image" && block.mediaId === `poster-${day.key}`);
  const poster = article.media.find(media => media.id === `poster-${day.key}`);
  if (index < 0 || !poster) return { replace };
  return { replace: { ...replace, [index]: <div className={s.scorecard}>
    <ContentImage media={{ ...poster, src: optimizedPosterSource(poster.src), caption: "", credit: "", alt: `Day ${day.day} ${day.stage} standings after six matches. ` + day.rows.map((row, rank) => `${rank + 1}. ${row.name}: ${row.total} points`).join("; ") }} />
  </div> } };
}
