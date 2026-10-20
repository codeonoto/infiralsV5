import "server-only";
import Image from "next/image";
import type { PublicArticle } from "@/lib/content/types";
import { storyMedia, standingsPostUrl } from "@/content/editorial/news-media";
import type { ContentSlots } from "@/components/content/blocks";
import c from "@/components/content/content.module.css";

function StandingsImage() {
  const media = storyMedia("news-bmsd-standings");
  return <div className={c.standingsImage}><figure className={c.editorialImage}><a href={media.src} target="_blank" rel="noopener noreferrer" aria-label="Open full-size BMSD standings"><Image src={media.src} width={media.width} height={media.height} alt={media.alt} unoptimized /></a><figcaption><a href={standingsPostUrl} target="_blank" rel="noopener noreferrer">KRAFTON India Esports · Original standings post</a></figcaption></figure></div>;
}
function BmicFeature() {
  const media = storyMedia("news-bmic-lineup-v1");
  return <div className={c.bmicFeature}><dl className={c.bmicFacts} aria-label="BMIC 2026 at a glance"><div><dt>BMIC 2026</dt><dd><time dateTime="2026-10-30">30 Oct</time> – <time dateTime="2026-11-01">1 Nov 2026</time></dd></div><div><dt>Host city</dt><dd>Mumbai, India</dd></div><div><dt>Field</dt><dd>16 teams</dd></div><div><dt>Countries</dt><dd>India · South Korea · Japan</dd></div></dl><figure className={c.editorialImage}><a href={media.src} target="_blank" rel="noopener noreferrer" aria-label="Open full-size BMIC lineup graphic"><Image src={media.src} width={media.width} height={media.height} alt={media.alt} unoptimized /></a></figure></div>;
}
// Local presentation overlay. Original article records and approval fingerprints remain intact.
export function newsBodySlots(article: PublicArticle): ContentSlots | undefined {
  if (article.id !== "N-ES-BMSD-2026") return undefined;
  const tableIndex = article.body.findIndex(block => block.type === "table");
  const bmicIndex = article.body.findIndex(block => block.type === "paragraph" && block.text.some(part => part.text.startsWith("KRAFTON has scheduled BMIC")));
  return {
    replace: tableIndex < 0 ? {} : { [tableIndex]: <StandingsImage /> },
    after: bmicIndex < 0 ? {} : { [bmicIndex]: <BmicFeature /> },
  };
}
