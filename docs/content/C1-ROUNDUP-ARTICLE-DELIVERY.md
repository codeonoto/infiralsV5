# C1 — Roundup Article visual prototype

Owner ne Guide Article visual direction approve karke Roundup Article redesign authorize kiya. Reference: `C:/Users/onoto/Downloads/f40e678d58ff4856588cd1779810ad08.jpg`. Yeh local C1 layout hai; koi actual weekly report, publication ya release nahi.

Preview: http://localhost:3001/dev/content-c1/roundup

## Reference analysis aur implementation

Reference ka mood: misty sage landscape hero, loose chunky white title, muted ivory/sage section bands, earthy rust-orange highlights, light sans-serif copy aur generous whitespace. Screenshot ka exact font identify nahi hua; original equivalent pairing choose ki: self-hosted DynaPuff 600 headings + Nunito Sans prose. Existing homepage/Guide Article fonts ko replace nahi kiya.

Original inline SVG landscape: layered mountains, evergreen silhouettes, sun, winding path, meadow grass aur small birds. Reference ke distinctive red octopus, photos, branding, copy ya services layout reproduce nahi kiye. No generated raster assets/new external media; no image-generation approval needed. Landscape decorative aria-hidden hai, report/evidence screenshot nahi.

Hero contains edition category, original headline, short deck and reading anchor. Ivory/sage introduction band ke baad left contents/progress, central near-white reading area, aur desktop par compact edition note. Reading column restrained width aur airy line-height rakhta hai. Rust headings/subtle dividers theme ko hold karte hain; no enclosing page card. Shared SiteFooter root layout se hi aata hai; ending band editorial navigation hai, duplicate footer nahi.

Article sections:

1. This edition: coverage boundaries, freshness and development disclosure.
2. Results at a glance: horizontally scrollable, labelled field-placement table.
3. Beyond the score: story/context treatment and verification disclosure.
4. On the horizon: upcoming schedule placement, with dates/timezone/watch-source needs.
5. Sources & checks: primary source, facts-as-of, coverage dates, rights/credits.
6. Corrections: future correction policy, no invented published change.
7. Keep exploring: working local guide/news preview links.

Contributor, period, event selection, results, sources and publication remain explicitly pending. No fake event/result/quote/score/date/source URL. No research or first-hand testing claim.

## Shared behaviour and boundaries

Reused GuideContents via optional className; its existing scroll algorithm, grey intro state, active aria-current and same-frame marker/fill remain. Roundup scopes the rail colours and layout. Optional className defaults empty, preserving Guide Article. The old inline NewsArticle fixture was replaced by the new component; other C1 listing fixtures unchanged. Full-width preview wrapper now includes Roundup. Header palette is scoped to body containing Roundup and reverts on other routes; shared header source not modified in this refinement.

Desktop grid collapses from three columns to two below 1200px and to a stacked layout below 850px. Mobile contents stays native collapsible details, table keeps its own scroll area, quick-summary groups stack, decorative stamp hides before crowding the title. Existing focus outline/motion policy retained; no new timers or permanent animation loops. Functional icons from Phosphor SSR. Native links use existing local routes or actual section anchors.

All changes stay under development-only C1 routes, with existing loopback/development gates, noindex/private/no-store. No public News registry, Discover integration, publishing workflow, auth/backend, analytics, automation, commit, push, deployment or provider changes. C2 not started.

## Verification and actual limits

- Focused ESLint/typecheck passed; full lint zero errors, existing unused `source` warning in untouched `scripts/import-profile-game-catalog.mjs:35`.
- Isolated webpack production build passed: 42 static pages. New heading font compiled successfully.
- 21 tests passed: 19 existing C1 isolation checks plus two navbar panel regression checks. No auth/provider access in these tests.
- Selected solid-surface text contrast computed: minimum 5.147:1 across the nine checked body/header/sidebar/button combinations. See [contrast data](evidence/c1/roundup-reference-contrast.json). Hero art-overlay contrast is not claimed verified by that calculation.
- React/source review: minimal optional prop to existing contents client component; rest server-rendered; heading hierarchy, table caption, source disclosure, decorative SVG semantics and resize/listener cleanup retained.
- Browser attempt returned **Local browser use is disabled in Work settings**. No new desktop/mobile screenshot, actual responsive/overflow, focus, hero contrast, visual fidelity or live scrollspy verification can be claimed for this new design. Earlier roundup screenshots depict the old fixture and are not evidence for this version.

**Status: implementation/code checks complete; browser verification and owner Roundup visual approval pending.** Guide Article owner's visual approval remains recorded separately. Stop at C1 review; C2 not started.

## Owner refinement — orange-red palette, continuous curves and controls

Owner requested a stronger page-specific orange-red theme, better polish, curved content edges and the same button examples as Guide Article. This supersedes the earlier sage-led palette description above.

- Warm sunset landscape, terracotta `#a13e29` headings/primary controls, charcoal-brown prose and pale blush `#f8e8df` surfaces. No sage UI controls remain. DynaPuff is retained for expressive headings; reading hierarchy is quieter with 17px desktop prose, 16px mobile, more whitespace and restrained 37px section headings.
- Removed the central boxed reading surface and its straight top border. Full-width white reading world now owns a masked curved cap. Each following full-width surface owns the shared curve, aligning the previous band's bottom with the next band's top: hero → intro → reading → closing → white buffer. Story/calendar blocks also have matching curved caps. Outer table corners are softened; internal table rules remain for legibility. SiteFooter source/top unchanged, with a plain white ending before the root footer.
- Sidebar selection/progress, table header, callouts, calendar, navbar controls, coin border and scrollbar now follow the orange-red family. Original navbar font retained. Scope remains body containing this Roundup only.
- Added final `#roundup-buttons` section and contents entry. Seven Guide-style examples: primary, soft secondary, outline, underline/text, native disabled, disabled loading sample and icon-only. Same 46px target height/pill treatment; primary/outline icons sit inside 30px circles. Real local anchors/routes for enabled examples, accessible icon name, no fake operations or live loading state. Related-reading controls use the same treatment.
- Typecheck, focused/full ESLint and isolated webpack production build passed (42 static pages). Full lint still has only the unrelated `scripts/import-profile-game-catalog.mjs:35` unused `source` warning. Static local-anchor check found no unresolved targets; seven button variants present.
- Updated [orange palette contrast evidence](evidence/c1/roundup-orange-contrast.json): eight solid-surface text/control pairs, minimum 5.983:1. Hero artwork-overlay, actual focus/hover and disabled appearance are not covered by those numeric checks.
- Browser retry still returned **Local browser use is disabled in Work settings**. No fresh screenshot, actual desktop/mobile visual/overflow, scroll, or hover claim is made. Implementation complete, browser verification and owner visual approval pending. No new image generation, public routing/registry, footer edit, deployment or C2 work.

## Owner refinement — mini-window summary cards

Owner supplied a small overlapping-window reference and identified the existing Coverage/Results/What's next summary area. Those three summaries now use thin outlined, softly rounded mini-window cards with peach/terracotta/butter title bars, small decorative close marks, inset icon tiles and warm ivory copy areas. Desktop cards are gently staggered vertically while retaining separate readable columns; content does not overlap. Mobile stacks them with horizontal icon/text arrangement. Close marks are decorative Phosphor X icons, aria-hidden, not fake dismiss controls. Existing English copy retained; no reference branding/copy/assets imported. Focused ESLint/typecheck passed. Current browser setting still prevents fresh visual verification; owner approval pending. C1 only.

Owner follow-up: closing band's lower curve now meets a black, 1px connector matching the existing SiteFooter, replacing the 65px white buffer. Shared footer source/design untouched; only the Roundup connector changed. Typecheck passed; visual verification remains pending under the disabled local-browser setting. Clarified the existing C0 policy: separate stable page per real covered week; subsequent weeks do not overwrite older editions, and corrections/updates remain on the relevant edition. This is planned publishing behaviour, not implemented archive/publishing infrastructure in C1.

Owner selected Sunday editions covering Monday–Sunday and supplied a ring-bound calendar reference. Hero's circular edition stamp is replaced by an original CSS calendar badge: peach title bar, two binding rings, ivory face, terracotta outline and layered paper shadow. Current development badge says MON to SUN / Dates to be confirmed / Sunday edition / Development preview; no fabricated coverage dates or live clock. Article metadata and intro reflect this coverage cadence. On smaller screens calendar stacks below the hero copy instead of disappearing. Actual edition will require its real date range, separate publication date and explicit facts-as-of cutoff/timezone; a Sunday publication must not imply late Sunday events are already verified. No scheduling/automation or publishing backend created. Focused ESLint/typecheck passed; visual verification remains pending while local browser use is disabled.

Latest owner refinement: closing “Return to News” now uses the existing orange-red outline pill variant with circular arrow badge. Removed the connector's decorative wave on all breakpoints so the peach closing band's bottom meets the existing black footer on a straight edge; closing band's top curve retained. Shared footer source unchanged. Focused ESLint/typecheck passed; fresh visual check remains pending under the disabled local-browser setting. C1 only; C2 not started.

## Owner visual approval

Owner confirmed “done kardo is page ko bhi perfect hai abhi ke liye”. **Roundup Article C1 design visually approved and closed for this iteration.** Guide Article is separately approved. Earlier pending-approval notes above are historical; fresh agent browser captures remain unavailable and are not retroactively claimed. This approval does not authorize real event reporting/publication, automatic Sunday posting, production release or C2. Other C1 page reviews remain pending. No further implementation started.
