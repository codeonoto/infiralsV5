import type { EditorSection } from "@/lib/admin/article-editor-model";

/**
 * Reader-facing heading ids for Article Room sections.
 *
 * The contents rail and the rendered <h2>/<h3> must agree, and the id has to
 * survive title edits without colliding with another section. The title slug
 * keeps it human-readable; the short section-id suffix keeps it stable/unique.
 * This module is deliberately plain (no "use client") so server components can
 * call it while the block renderer uses the same function on the client.
 */
export function slugifyHeading(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
}

export function articleSectionHeadingId(title: string, sectionId: string) {
  const slug = slugifyHeading(title) || "section";
  const suffix = (sectionId || "")
    .replace(/^local:/i, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase()
    .slice(0, 6) || "1";
  return `${slug}-${suffix}`;
}

/** Contents-rail entries for a section tree, using the same ids as the headings. */
export function articleSectionContents(rows: EditorSection[]): { id: string; title: string }[] {
  return rows.flatMap(row => [
    { id: articleSectionHeadingId(row.title || "Untitled section", row.id), title: row.title || "Untitled section" },
    ...articleSectionContents(row.children),
  ]);
}
