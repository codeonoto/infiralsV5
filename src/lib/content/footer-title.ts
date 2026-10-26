/** Compact footer labels only; article headings and metadata stay unchanged. */
export function footerTitleLabel(title: string, maxWords = 8) {
  const normalized = title === title.toUpperCase()
    ? title.toLowerCase()
      .replace(/(^|[.!?]\s+)([“"‘']?)([a-z])/g, (_, start, quote, letter) => start + quote + letter.toUpperCase())
      .replace(/\b(pc|obs|smp|infirals|soul|bmsd|bgmi|pubg)\b/gi, word => word.toUpperCase())
    : title;
  const words = normalized.trim().split(/\s+/);
  return words.length > maxWords
    ? words.slice(0, maxWords).join(" ").replace(/[.,:;!?–—-]+$/, "") + "…"
    : normalized;
}
