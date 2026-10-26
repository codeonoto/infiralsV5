import Image from "next/image";
import { ArticleVisual } from "./article-visual";
import { RatingSignals, MapRotation } from "./article-visual-widgets";
import type { PublicArticle } from "@/lib/content/types";
import type { ContentSlots } from "./blocks";
import { ArticleText } from "./article-text";
import s from "./rupesh-news-details.module.css";
export function valorantBodySlots(article: PublicArticle): ContentSlots {
 const slots: ContentSlots={replace:{},after:{}};
 article.body.forEach((block,i)=>{
  if(block.type==="image") {const m=article.media.find(m=>m.id===block.mediaId);if(m){const image=<Image src={m.src} alt={m.alt} width={m.width} height={m.height} loading="lazy" unoptimized className={s.rotationPoster}/>;const next=article.body[i+1];if(block.mediaId==="rating-scene"&&next?.type==="paragraph"){slots.replace![i]=<div className={s.split+" "+s.reverse}>{image}<p>{next.text.map((t,k)=><ArticleText text={t.text} key={k}/>)}</p></div>;slots.replace![i+1]=null;}else slots.replace![i]=image;}}
  if(block.type==="heading"&&block.id==="map-rating")slots.after![i+1]=<ArticleVisual label="Riot’s published inputs" title="Four signals, one map rating"><RatingSignals/></ArticleVisual>;
  if(block.type==="heading"&&block.id==="map-pool")slots.after![i+1]=<MapRotation/>;
 });return slots;
}
