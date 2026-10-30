import type { Block, PublicArticle } from "./types";

const momentLabels: Record<string, string> = {
  "day-one-rehosts": "Nebula's replayed win",
  "gladiators-comeback": "Gladiators' comeback",
  "soul-day-two-finale": "SOUL's Miramar win",
  "smash-race": "The Smash race",
  "v1ba-one-point": "V1BA's last finish",
};

const fillerWords = new Set(["a", "an", "and", "as", "at", "after", "before", "but", "by", "for", "from", "in", "into", "of", "on", "or", "over", "the", "to", "with", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]);

function trimToWordBudget(text: string, budget: number) {
  const words = text.trim().split(/\s+/);
  let kept = "";
  for (const word of words) {
    const next = kept ? `${kept} ${word}` : word;
    if (next.length > budget) break;
    kept = next;
  }
  if (!kept) kept = words[0];
  const parts = kept.split(/\s+/);
  // A dangling "and", "after" or a bare count reads worse than the previous word.
  const dangling = (word: string) => {
    const plain = word.toLowerCase().replace(/[^a-z0-9]/g, "");
    return fillerWords.has(plain) || /^\d+$/.test(plain);
  };
  while (parts.length > 2 && dangling(parts[parts.length - 1])) parts.pop();
  return parts.join(" ");
}

/**
 * Reading-contents titles sit in a narrow rail, so long headings are cut to a
 * few words: a label before a colon, or a short word budget. Subsections keep
 * an even tighter budget than top-level sections. Full title stays in the link's
 * title/aria-label, so nothing is lost for keyboard and screen-reader users.
 */
export function contentsShortTitle(title: string, level: 2 | 3): string | undefined {
  const full = title.trim();
  if (!full) return undefined;
  const budget = level === 3 ? 18 : 27;
  let head = full;
  const colon = full.indexOf(":");
  if (colon > 3) head = full.slice(0, colon).trim();
  if (head.length > budget) head = trimToWordBudget(head, budget);
  return head === full ? undefined : `${head}…`;
}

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
