import Image from "next/image";
import { articleIllustrations } from "@/content/editorial/illustrations";
import c from "./content.module.css";

export function ArticleIllustration({ articleId, decorative = false }: { articleId: string; decorative?: boolean }) {
  const artwork = articleIllustrations.find(item => item.id === articleId);
  if (!artwork) return null;
  return <figure className={decorative ? c.bmsdScene : c.articleIllustration} data-illustration={artwork.asset} aria-hidden={decorative || undefined}>
    <Image src={`/assets/content/articles/${artwork.asset}.webp`} width={artwork.width} height={artwork.height} alt={decorative ? "" : artwork.alt} loading="lazy" unoptimized />
  </figure>;
}
