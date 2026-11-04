import {articleImportMaximumWords,articleImportMinimumWords,articleImportReferenceUrl,articleImportReferenceWords,articleImportTemplate} from "./article-import";
import type {ArticleKind,EditorTopic} from "./article-editor-model";

export const articleAiSkillFiles=[
  {name:"Humanizer skill",href:"/admin/article-ai/humanizer.md",file:"humanizer.md"},
  {name:"SEO audit skill",href:"/admin/article-ai/seo-audit.md",file:"seo-audit.md"},
] as const;
export function articleAiMinimumWords(value:number){
  return Math.max(articleImportMinimumWords,Math.min(articleImportMaximumWords,Math.round(value)));
}
/** Operator-facing prompt for the article JSON template. */
export function articleAiBrief(kind:ArticleKind,topics:EditorTopic[],minimumWords:number){
  const target=articleAiMinimumWords(minimumWords);
  const template=articleImportTemplate(kind,topics,target);
  const topicList=topics.map(topic=>`- ${topic.kind}: \`${topic.id}\` (${topic.label})`).join("\n");
  const blocks=Object.entries(template._blockGuide).map(([type,value])=>`- \`${type}\`: \`${JSON.stringify(value.shape)}\``).join("\n");
  return `# INFIRALS article writing brief

You are writing one article for INFIRALS. Return the completed JSON in both forms: a JSON file for download, and one complete copyable code block of the same JSON for pasting. Both must be identical. Do not add a greeting or explanation outside those two deliverables.

## Attached files

1. The article JSON template for this article type. Keep its schema and \`_minimumWords\`, and fill the empty fields.
2. This brief.
3. \`humanizer.md\`. Apply the full process before returning the article.
4. \`seo-audit.md\`. Use its on-page checks for the title, summary, headings, search intent and internal link opportunities.

## Required skills

Read both attached skill files before writing.

- **Humanizer.** Remove AI-sounding patterns: not-X-but-Y contrasts, one-line closers, forced triads, staged openings, inflated significance, borrowed authority, decorative bold labels, em dashes and chatbot leftovers. Keep every fact, source and proper name. Match a specific editorial voice instead of a generic assistant voice. No em dashes or en dashes in the final article.
- **SEO audit.** Write for one clear search intent. Use a specific, useful title and summary. Use descriptive sentence-case headings, short paragraphs and real internal links where the site has a matching page. Do not stuff keywords. Do not invent statistics or sources to improve a section.

## Length and quality

- Minimum body length: **${target.toLocaleString("en-IN")} words**, excluding code blocks.
- The reference article is ${articleImportReferenceUrl} (${articleImportReferenceWords.toLocaleString("en-IN")} words). Treat it as the minimum quality bar for depth and structure.
- If the operator asks for a longer article, follow the longer number. Count the words before returning. A short article is a failed response.
- Write ${kind==="news"?"a complete news report":"a complete guide"} with at least six substantive sections, a clear opening and a practical close. Do not pad with repetition or generic background.

## Choose blocks where they help

The template uses \`sections[].blocks\`. Pick the block that fits the material instead of making every section plain text. Allowed blocks:

${blocks}

Use facts for event details, stats for verified figures, timeline for a sequence, checklist for takeaways, FAQ for real reader questions, table for comparisons, quote for real quotes, callout for a useful aside, and poll only when the operator wants a reader poll. Video, countdown and poll blocks require real information from the operator. A poll may include \`expiresEnabled: true\` and a real IST \`expiresAt\` (\`YYYY-MM-DDTHH:mm\`); after that time readers see final results only. Image files, galleries, hotspots, comparisons, teams, related articles and source blocks are added manually in the editor. Use resources blocks for useful verified app or website links, with name, optional description, href and action label. Use rows or grid layout. Do not invent destinations or include logo URLs; the operator adds logos manually. Use the image marker section below when a section needs a picture.

## Image markers

When a section needs a real image, place a standalone text block at the exact position where the image belongs. Use this format:

\`[IMAGE: short shot description | type: photo | orientation: landscape | alt: useful alt text]\`

Allowed types: \`hero\`, \`photo\`, \`screenshot\`, \`infographic\`, \`diagram\`. Allowed orientations: \`landscape 16:9\`, \`portrait 4:5\`, \`square 1:1\`. Describe the specific subject and framing, not a generic request. Keep the marker on one line. Do not add image URLs, Markdown image syntax or image fields. The operator replaces each marker with the real image and caption.

Examples:

\`[IMAGE: Vertical infographic comparing the three launch maps by size and style | type: infographic | orientation: portrait | alt: Comparison of Mumbai, Transit 213 and the third map]\`

\`[IMAGE: In-game screenshot of the new weapon attachment screen | type: screenshot | orientation: landscape | alt: Attachment screen showing the new barrel options]\`

## Facts and sources

- Use only verified information from the operator or real sources. Do not invent facts, quotes, results, dates, video ids or URLs.
- If a fact is missing, write around it or ask the operator. Do not guess.
- Add real sources with title, url and publisher. No placeholders.
- Cite factual claims with inline markers such as \`[^1]\` and \`[^2]\`. The number must match the source's position in the \`sources\` array, starting at 1. Add at least one citation whenever sources are present. Do not cite a source that is not in the list.
- Leave author, images, captions, credits, related articles, framing and accent for the editor. Do not add those fields.

## Template shape

\`\`\`json
{
  "schema": "infirals.article.v2",
  "_minimumWords": ${target},
  "article": {
    "kind": "${kind}",
    "topic": "<one id from the list>",
    "title": "",
    "summary": "",
    "publishedAt": "",
    "showPublishedTime": false,
    "coverageDate": "",
    "coverageFollowsPublish": true,
    "sections": [
      {"title": "Section heading", "blocks": [{"type": "text", "text": "Body copy"}], "children": []}
    ],
    "sources": [{"title": "Source title", "url": "https://example.com", "publisher": "Publisher"}]
  }
}
\`\`\`

## Topics

${topicList}

Keep \`_minimumWords\` at ${target} or higher. Return the finished JSON file only.`;
}




