import type { PublicArticle } from "@/lib/content/types";
import { ContentBlocks, ContentImage, type ContentSlots } from "./blocks";
import { storyMedia, standingsPostUrl, bmicVideoUrl } from "@/content/editorial/news-media";
import c from "./content.module.css";

export function publicNewsDetails(article: PublicArticle): ContentSlots | undefined {
  if (article.id !== "N-ES-BMSD-2026") return undefined;
  const index = article.body.findIndex(block => block.type === "paragraph" && block.text.some(part => part.text.startsWith("KRAFTON has scheduled BMIC")));
  const tableIndex = article.body.findIndex(block => block.type === "table");
  return {
    replace: tableIndex < 0 ? {} : { [tableIndex]: <><div className={c.standingsImage}><ContentImage media={storyMedia("news-bmsd-standings")} /><p><a href={standingsPostUrl} target="_blank" rel="noopener noreferrer">KRAFTON India Esports · Original standings</a></p></div><details><summary>Standings text version</summary><ContentBlocks article={{ ...article, body: [article.body[tableIndex]] }} /></details></> },
    after: index < 0 ? {} : { [index]: <><dl className={c.bmicFacts} aria-label="BMIC 2026 at a glance"><div><dt>BMIC 2026</dt><dd><time dateTime="2026-10-30">30 Oct</time> – <time dateTime="2026-11-01">1 Nov 2026</time></dd></div><div><dt>Host city</dt><dd>Mumbai, India</dd></div><div><dt>Field</dt><dd>16 teams</dd></div><div><dt>Countries</dt><dd>India · South Korea · Japan</dd></div></dl><ContentImage media={storyMedia("news-bmic-lineup-v1")} /><p><a href={bmicVideoUrl} target="_blank" rel="noopener noreferrer">KRAFTON India Esports · BMIC announcement</a></p></> },
  };
}
