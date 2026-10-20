import type { PublicArticle } from "@/lib/content/types";
import type { ContentSlots } from "./blocks";
import { InstagramVideo } from "./instagram-video";
import c from "./content.module.css";

export function publicNewsDetails(article: PublicArticle): ContentSlots | undefined {
  if (article.id !== "N-ES-BMSD-2026") return undefined;
  const index = article.body.findIndex(block => block.type === "paragraph" && block.text.some(part => part.text.startsWith("KRAFTON has scheduled BMIC")));
  if (index < 0) return undefined;
  return { after: { [index]: <><dl className={c.bmicFacts} aria-label="BMIC 2026 at a glance"><div><dt>BMIC 2026</dt><dd><time dateTime="2026-10-30">30 Oct</time> – <time dateTime="2026-11-01">1 Nov 2026</time></dd></div><div><dt>Host city</dt><dd>Mumbai, India</dd></div><div><dt>Field</dt><dd>16 teams</dd></div><div><dt>Countries</dt><dd>India · South Korea · Japan</dd></div></dl><InstagramVideo /></> } };
}
