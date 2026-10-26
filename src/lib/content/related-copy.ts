/** Keep complete words when a card has no authored sidebar copy. */
export function compactArticleCopy(value: string, limit: number) {
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length <= limit) return text;
  const part = text.slice(0, limit - 1);
  const boundary = part.lastIndexOf(" ");
  return part.slice(0, boundary > limit * 0.6 ? boundary : part.length).replace(/[,:;.!?–-]+$/, "") + "…";
}
