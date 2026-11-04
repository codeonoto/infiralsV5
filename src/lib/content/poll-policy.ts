import type {EditorBlock, EditorSection} from "../admin/article-editor-model";

type Poll = Extract<EditorBlock, {type:"poll"}>;

/** Only published, unambiguous polls can receive votes. */
export function publishedPoll(rows: {article:{sections:EditorSection[]}}[], id:string): Poll | null {
  const matches: Poll[] = [];
  function walk(sections:EditorSection[]) {
    for (const section of sections) {
      for (const block of section.blocks ?? []) if (block.type === "poll" && block.id === id) matches.push(block);
      walk(section.children);
    }
  }
  for (const row of rows) walk(row.article.sections);
  return matches.length === 1 && matches[0].question.trim() ? matches[0] : null;
}

export function pollAcceptsVote(poll:Poll, optionId:unknown, now=Date.now()) {
  if (typeof optionId !== "string" || !poll.options.some(option=>option.id===optionId && option.label.trim())) return false;
  if (!poll.expiresEnabled) return true;
  const expiry = Date.parse(`${poll.expiresAt}+05:30`);
  return Number.isFinite(expiry) && now < expiry;
}
