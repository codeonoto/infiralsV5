import type { Block, PublicArticle } from "./types";

const momentLabels: Record<string, string> = {
  "day-one-rehosts": "Nebula's replayed win",
  "gladiators-comeback": "Gladiators' comeback",
  "soul-day-two-finale": "SOUL's Miramar win",
  "smash-race": "The Smash race",
  "v1ba-one-point": "V1BA's last finish",
};

export function articleSubheading(article: PublicArticle, heading: Extract<Block, { type: "heading" }>): { title: string; shortTitle?: string } {
  const label = momentLabels[heading.id];
  if (article.id !== "N-ES-BMSD-2026" || heading.level !== 3 || !label) return { title: heading.title };
  const parent = article.body.findIndex(block => block.type === "heading" && block.id === "top-moments");
  const position = article.body.indexOf(heading);
  const section = article.body.slice(0, parent + 1).filter(block => block.type === "heading" && block.level === 2).length;
  const subsection = article.body.slice(parent + 1, position + 1).filter(block => block.type === "heading" && block.level === 3).length;
  const number = `${section}.${subsection}`;
  return { title: `${number} ${heading.title.replace(/^\d+\.\s*/, "")}`, shortTitle: `${number} ${label}` };
}
