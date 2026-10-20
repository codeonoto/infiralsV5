# C0 — Content aur route blueprint

19 October 2026. Scope: documentation only. Yeh proposed implementation contract hai, owner-approved route/design release nahi. Authority: [requirements](REQUIREMENTS.md), current C0 request aur [phase plan](PHASES.md). [Six briefs](C0-GUIDE-BRIEFS.md), [schema/workflow](C0-SCHEMA-WORKFLOW.md), [acceptance](C0-ACCEPTANCE.md).

## Current checkout inspection

| Evidence file | Code padhkar kya mila |
| --- | --- |
| `src/content/blog.ts` | Three existing posts; shared blogAuthor, sections, sources, images aur publication values. New schema se legacy records ko silently rewrite nahi karna. |
| `src/app/blog/page.tsx`, `src/components/blog/blog-catalog.tsx` | Existing Blog listing; local title/excerpt/topic/author search, topic/format filtering, latest/title sorting aur empty state. Yeh global search engine nahi hai. |
| `src/app/blog/[slug]/page.tsx` | Static params from blogPosts, dynamicParams=false, lookup + notFound, per-post canonical/OG, sources aur related posts. Visible date currently hard-coded `09 OCT 2026`; new articles mein copy nahi karna. Existing date accuracy ka audit C0 scope mein nahi. |
| `src/app/blog/layout.tsx` | Blog-specific motion provider; new pages automatically Blog descendants nahi honge. |
| `src/components/site-header.tsx` | Desktop Discover: Blogs, About us, Our Team. Mobile has its own flat groups: last group BLOGS, ABOUT US, CAREER; no Discover dropdown or Our Team entry currently. |
| `src/content/site.ts` | Separate navigation data and discordUrl. Desktop takes first three navigation entries; blindly inserting there could alter top-level links. |
| `src/content/search.ts`, `src/lib/metadata.ts` | Existing search metadata registry/helper; `/blog` included. New published content needs derived metadata/search eligibility later. |
| `src/app/sitemap.ts` | Root + searchPages + Store/About/Careers/Privacy/Terms, all blogPosts and careerRoles; Blog lastModified uses post.published. No new content publication filter exists yet. |
| `src/app/robots.ts` | Allows `/`, disallows `/api/`, points to sitemap. Robots cannot protect drafts. |
| `next.config.ts` | Existing privacy/vision/future-platform redirects; no Blog migration or Guides/News redirects. |
| `src/proxy.ts` matcher | Content paths are outside current account/profile matcher; public reading must stay independent of login. No auth changes planned. |
| `src/components/realms/realms-header.tsx` | Separate Realms menu, Home/Realms/About anchor. Preserve this route-specific treatment. |

No `src/app/guides`, `src/app/news` or `src/app/discover` routes found. This is local source evidence, not HTTP or deployed behavior evidence. Dirty checkout includes cleanup deletions and unrelated profile work; preserve all. [Cleanup](../CLEANUP-20261018.md) was read, not repeated; its historical verification is not a current C0 test result.

## Exact proposed registry

All paths below are reserved planning paths, not existing public pages. Article titles are English; explanatory handoff Hinglish. Topic keys singular `creator`, not `creators`.

| Route / ID | Role | Public eligibility later |
| --- | --- | --- |
| `/guides` | Published guide directory, three topic choices and useful search/filter | At least one published guide; launch batch target six |
| `/guides/minecraft` | Server/SMP and plugins guide listing | At least one published Minecraft guide |
| `/guides/creator` | OBS and YouTube beginner guide listing | At least one published Creator guide |
| `/guides/esports` | Entry and practice education listing | At least one published Esports guide |
| `/guides/minecraft/java-smp-server-setup` / G-MC-01 | Java SMP setup guide | Approved, published record |
| `/guides/minecraft/paper-plugin-installation-troubleshooting` / G-MC-02 | Safe plugin install/recovery guide | Approved, published record |
| `/guides/creator/obs-first-gaming-recording-stream` / G-CR-01 | OBS local recording and optional stream branch | Approved, published record |
| `/guides/creator/first-gaming-youtube-video-thumbnail` / G-CR-02 | First video/edit/thumbnail/upload guide | Approved, published record |
| `/guides/esports/amateur-tournament-entry-checklist` / G-ES-01 | Eligibility/rules/entry guide | Approved, published record |
| `/guides/esports/beginner-team-practice-routine` / G-ES-02 | Adaptable practice/review guide | Approved, published record |
| `/news` | Selected verified updates + roundup directory | At least one real published news record |
| `/news/esports` | Major India/global events and multi-game weekly roundup | First intended populated desk; no actual story selected yet |
| `/news/{desk}/{story-slug}` | One original sourced story or dated roundup | desk in allowed registry; real approved story only |

Allowed news desk keys: `esports`, `minecraft`, `creator`. Minecraft/Creator desk paths `/news/minecraft` and `/news/creator` are reserved but dormant until useful verified material is published. Do not create empty indexable desks or menu links. No event/game subdirectories. Roundup slug convention: `weekly-esports-roundup-{period-end-YYYY-MM-DD}`, date from actual covered period, not drafting date. No concrete roundup URL, event, score or publication date is invented in C0. One roundup per period; corrections update that record.

## Collision and canonical rules

1. Separate namespaces `/blog`, `/guides`, `/news`. Guides use exactly topic + article slug: `/guides/{topic}/{slug}`. No ambiguous `/guides/{article}` or catch-all subtopic hierarchy in release one. News uses desk + slug. Static topic/desk indices own their two-segment paths.
2. Normalize proposed slug to lowercase ASCII kebab-case before reservation. Reject empty segments, slash/backslash, dot segments, encoded separators, query/fragment characters and leading/trailing/repeated hyphens. No silent renaming on publication.
3. Reserve `minecraft`, `creator`, `esports`, `all`, `search`, `feed`, `rss`, `page`, `tag`, `tags`, `category`, `categories`, `archive`, `new`, `edit`, `preview`, `api`, `index` as article slugs in both namespaces. Future category names require registry review before adding.
4. IDs globally unique and immutable; canonical paths unique across all states, including drafts/withdrawn records. Same slug in different topics technically distinct but editorial review should disambiguate overlapping intent. Exact duplicate canonical or normalized variants fail validation.
5. Proposed examples: `/guides/minecraft` is a topic, `/guides/minecraft/minecraft` is rejected, duplicate G-MC-01 path rejected, `/guides/creator/obs-first-gaming-recording-stream` valid only for its registered ID. Unknown topic/desk/slug and drafts return real 404s later.
6. Related IDs resolve through registry; no hard-coded links to future drafts. Only published destinations render. Pending related guide falls back to its populated topic or another relevant published article; never expose a draft title/path.
7. Canonical excludes query/fragment and uses existing site origin/trailing-slash convention. Search/sort/filter variants canonicalize to base listing, do not enter sitemap or create new category routes.
8. After publication, keep path stable across title edits. Exceptional path move needs explicit editorial decision, one permanent old-to-new redirect, canonical/sitemap/related-link updates and regression checks; retain old alias reservation, avoid redirect chains. No redirects implemented here.

## Existing Blog preservation registry

Keep `/blog` and each path below with existing content, canonical and discoverability. No rename to News, duplicate republishing or blanket redirect:

- `/blog/gaming-stress-and-finding-balance`
- `/blog/india-mobile-esports-and-the-pc-gap`
- `/blog/esports-belongs-in-the-school-conversation`

Future related reading can reference these as legacy published records without applying a new approval state to existing Blog content. Sitemap must retain these entries. New content schema does not retroactively certify their sources, bylines or testing.

## Discover integration plan — C2 only

Desktop `desktopGroups` Discover proposed order: Guides → News → Blogs → About us → Our Team. Exact targets `/guides`, `/news`, `/blog`, `/about`, `/about#team`. Add Guides/News only when their public index has eligible content; absent useful News, hold that link and mark launch condition pending. Do not ship dead navigation for a prototype.

Mobile: preserve existing groups and CAREER `/careers`; extend the last group to GUIDES → NEWS → BLOGS → ABOUT US → OUR TEAM → CAREER. Our Team `/about#team` is a proposed parity addition, visibly identified here because current mobile lacks it. No standalone Discover page, no new top-level desktop tab. Preserve close-on-selection, focus return, touch target size, keyboard behavior and current-page handling; nested guide/news routes should mark Discover active. Hash link remains a section link, not a second current page.

Inspect shared `navigation`, header inert tone copies, dropdown active detection and mobile groups together in C2; derive repeated representations consistently. Preserve header appearance, Register/Profile controls, Realms header and SiteFooter. No Guides/News-specific footer. C5 must check desktop click/keyboard, mobile open/select/close, nested route indication, Blog access and About/team anchors.

## Reference handoff — future C1 only

Image inspected: soft blue-grey canvas, white rounded main surface, six pastel media cards, white reading/copy areas, charcoal text and soft shadows. Adopt cheerful blue/mint/butter/blush/peach accents; exact tokens, contrast and layout are C1 decisions. Preserve compatible About typography, existing functional Phosphor icons and homepage/navbar treatment. Do not copy reference brand, illustrations, text, signup control or footer. No tokens, UI, mockups, assets or images generated in C0.
