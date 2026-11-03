// Reading-time helpers shared by the Article Room and the public article pages.
// Pure functions only: safe in client and server components.
import type {EditorArticle,EditorSection} from "@/lib/admin/article-editor-model";

const wordsIn = (value: string) => value.replace(/[`*_>#|~-]/g, " ").trim().split(/\s+/).filter(Boolean).length;

function sectionWords(section: EditorSection): number {
  const blocks = Array.isArray(section.blocks)
    ? section.blocks
    : [
      ...(section.image ? [{ type: "image" as const }] : []),
      ...(section.text.trim() ? [{ type: "text" as const, text: section.text }] : []),
      ...((section.codeBlocks ?? []).filter(block => block.text.trim()).map(block => ({ type: "code" as const, text: block.text }))),
    ];
  let words = 0;
  for (const block of blocks) {
    if (block.type === "text") words += wordsIn(block.text);
    else if (block.type === "code") words += Math.ceil(block.text.trim().split(/\s+/).filter(Boolean).length);
    else if (block.type === "quote") words += wordsIn(block.text);
    else if (block.type === "callout") words += wordsIn(`${block.title} ${block.text}`);
    else if (block.type === "checklist") words += wordsIn(block.items.join(" "));
    else if (block.type === "facts") words += wordsIn(block.items.map(item => `${item.label} ${item.value}`).join(" "));
    else if (block.type === "timeline") words += wordsIn(block.items.map(item => `${item.title} ${item.text}`).join(" "));
    else if (block.type === "table") words += wordsIn([block.caption, ...block.columns, ...block.rows.flat()].join(" "));
    else if (block.type === "faq") words += wordsIn(block.items.map(item => `${item.question} ${item.answer}`).join(" "));
    else if (block.type === "resources") words += wordsIn([block.title,...block.items.map(item=>`${item.name} ${item.description} ${item.label}`)].join(" "));
    else if (block.type === "related" || block.type === "teams" || block.type === "stats" || block.type === "cta") words += wordsIn(block.title ?? "");
    else if (block.type === "poll") words += wordsIn(`${block.question} ${block.options.map(option => option.label).join(" ")}`);
  }
  return words + section.children.reduce((sum, child) => sum + sectionWords(child), 0);
}
export function editorWordCount(article: EditorArticle) {
  return article.sections.reduce((sum, section) => sum + sectionWords(section), 0);
}
export function readingMinutesFromWords(words: number) {
  return Math.max(1, Math.round(words / 220));
}
/** Owner override wins; otherwise auto from the authored content. */
export function editorReadingMinutes(article: EditorArticle) {
  if (Number.isInteger(article.readingMinutes) && (article.readingMinutes ?? 0) >= 1) return article.readingMinutes!;
  return readingMinutesFromWords(editorWordCount(article));
}
/** Reading time for the legacy public body (static/registry articles). */
export function publicReadingMinutes(body: import("@/lib/content/types").Block[]) {
  let words = 0;
  for (const block of body) {
    if (block.type === "paragraph") words += wordsIn(block.text.map(part => part.text).join(""));
    else if (block.type === "list") words += wordsIn(block.items.join(" "));
    else if (block.type === "step") words += wordsIn(`${block.title} ${block.text}`);
    else if (block.type === "callout") words += wordsIn(`${block.title} ${block.text}`);
    else if (block.type === "table") words += wordsIn([block.caption, ...block.columns, ...block.rows.flat()].join(" "));
    else if (block.type === "source") words += 1;
  }
  return readingMinutesFromWords(words);
}
