# Company pages — homepage design baseline

Historical plan. Superseded by the user's combined About-page redesign on 2026-10-09; see `about-redesign.md`. The separate Vision and Future Platforms pages have been removed.

Prepared 2026-10-09. Implemented after the user approved the plan and image generation. Verification is recorded in `company-pages-validation.md`.

## Scope decision

Implemented three pages at `/vision`, `/about`, and `/future-platforms`. Company navigation, grouped footer links, and the About closing card now lead to these routes.

Use the current homepage's design and motion system. Do not import Realms typography, newspaper layouts, artwork, or route components. Homepage appearance, copy, teddy scrubbing, and other approved routes remain intact. Only the relevant Company/Community links and About closing-card destination need intentional navigation updates after routes exist.

## Baseline inspected

- Read root AGENTS.md, DESIGN.md, homepage token comparison, homepage layout and components, header/footer, motion preference, loader, carousel, folder cards, keyword markers, route transition, and current brand brief at `S:/CoreProjects/info.md`.
- Repository search found no SKILLS.md or skills.md. Actual local skill files are `.agents/skills/design-taste-frontend/SKILL.md` and `.agents/skills/optimize-web-animations/SKILL.md`. The repository reserves the former for Realms; use the animation skill for new motion work, with explicit homepage direction governing visual decisions. Do not use Sites.
- Reviewed local Next.js 16.4 documentation for pages/layouts and CSS Modules. Dedicated static routes can sit alongside the existing `[section]` route. Scope new styling with CSS Modules or route-root selectors, including any font aliases.
- Live baseline: `http://127.0.0.1:3001/`, desktop 1440 × 900 and mobile 390 × 844. Inspected hero, chapter entrance, navbar surface transition, folder keyboard reveal, closing fill, mobile navigation, footer, and initial loader glass.
- Teddy remained paused while ArrowRight changed its time from approximately 1.512 to 1.754 seconds. Navbar mask paths changed with rounded chapter geometry. A folder's keyboard focus revealed its portrait fan; its print size adapts to space below the header. Mobile sample had no horizontal document overflow and disabled hero header glass.
- Loader source uses INFIRALS → PLAY → CREATE → BELONG morphing and yellow readiness progress; reload visibly began with glass. Complete morph timing, pointer/touch scrubbing, individual print hover blur, and reduced-motion behavior still need dedicated verification during implementation. This inspection is not a performance or memory certification.
- Existing checkout contains substantial uncommitted Realms/shared work. Preserve it; keep changes narrow.

## Shared visual language

Use black, white, `#e5e5e5` canvas, `#d1ffca` mint, and `#fff100` yellow. Follow current runtime styles where they supersede DESIGN.md: fluid responsive gutters, approved glass and restrained gradients, real homepage fonts, rounded surfaces, small colored-dot tags, and sparse marker accents.

Reuse Anton for main condensed statements, Barlow Condensed for editorial sections where the homepage uses it, Arial for narrative copy, Inter for navigation, and JetBrains Mono for small labels. No new font dependency is needed.

Keep page compositions distinct. Do not repeat the full homepage sequence or put a full-screen teddy hero on all three pages.

## Page structure and content

| Proposed page | Composition | Content boundaries |
| --- | --- | --- |
| Our Vision | Warm-gray type-led opener with a compact teddy accent; black manifesto; connected Play/Create/Compete/Work/Learn/Belong pathway; white contribution section; radial community CTA | Explain the direction toward one connected ecosystem and practical growth. Treat earning opportunities as ambition, not guaranteed income. Link deeper product details to Future Platforms. |
| About Us | Editorial opener; origin and name meaning; short gaming-to-community story; founder profile; core team; cross-links to Vision and community | Use brand-relevant founder story from info.md. Sblock / Deepanshu Sahu is Founder, Beast Co-Founder, Rupesh and Darky Managers. Respect Krishna/Sudarshan Chakra symbolism in copy; preserve the original logo. Keep history short and link to Realms for the archive. |
| Future Platforms | Compact future-facing opener; two large asymmetric xStudio/xSkills features; supporting Store panel; simple learning-to-practice-to-opportunity pathway; announcements/community CTA | Clearly mark xStudio and xSkills Planned platform and Store Coming soon. Explain intended audiences and directions. Launch dates remain TBD. No operational marketplace, courses, payments, enrollment, certifications, or application promises. |

Proposed working headings: Vision — “YOUR PASSION. A SHARED FUTURE.”; About — “THE PEOPLE BEHIND THE PLAY.”; Future Platforms — “THE NEXT CHAPTER IS TAKING SHAPE.” These are draft copy, not changes to the homepage hero.

Avoid repeated blocks of identical prose between pages. Existing facts and identity come from info.md and current supplied content, not inferred subscriber totals or invented achievements. Team photos must be supplied/verified; use names and roles if unavailable. Do not generate portraits of real people.

## Asset plan

Start with existing media; no new image is required for the first version.

- Reuse original brand vector and approved teddy artwork from `public/assets/landing/services/` for a small visual accent where it fits.
- Reuse the existing xStudio workspace concept from `public/assets/landing/mockups/xstudio-workspace.webp`, with a visible concept label on the future page.
- xSkills can use the existing typographic Learn/Apply/Share/Earn approach; the obsolete xSkill laptop artwork was removed, so do not reference it.
- About uses genuine supplied founder media only if suitable; other team members can use typographic profiles.
- If an xSkills-specific image becomes useful, propose one matching the existing knitted mint beanie, INFIRALS embroidery, teddy materials, and warm-gray setting. Avoid fake product screens or implied working functionality. Store any approved generated originals and prompts in a route-specific `assets/company/` folder, with optimized outputs in `public/assets/company/`.

## Component and interaction plan

- Reuse BrandLogo, Icon/Phosphor, KeywordText, RegisterButton, motion preference, and existing visual tokens.
- Keep SiteHeader's overlapping surface masks and duplicate-layer geometry. Masks already run on non-Realms pages; the hero-rest glass condition currently checks `/`. Extend that condition only to the explicitly chosen new-route hero treatment, retaining the mobile exception and homepage behavior.
- Reuse the grouped homepage SiteFooter for the chosen company routes; currently all non-home/non-Realms pages receive LegacyFooter. Preserve that treatment on unrelated routes.
- Parameterize closing-card destinations/copy without changing homepage defaults except the requested About link. Retain cursor-origin radial yellow fill, arrow loops, visible focus, and mobile tap access.
- Reuse marker left-to-right reveal, once-only heading/body entrances, and cleanup patterns. Build a route-scoped motion wrapper rather than blindly reusing HomeMotion: it includes homepage pinning and a Lenis instance.
- Future product panels may use the existing HoverStack interaction with readable mobile/focus fallbacks. Avoid autoplay unless there is a real need; no new continuous animation is required.
- Preserve homepage folder interactions without moving the whole SMP collection onto these pages. FolderCard is currently tied to server titles, artwork paths, and `/realms`; extract a generic mechanism only if the new content genuinely needs it.
- Reuse global route glass transitions. If adding HomeLoader to new pages, coordinate it with RouteTransition to avoid stacked overlays. Do not add a fixed 4.5-second loader to every internal click by default.
- Pause any continuous work offscreen or when the tab is hidden. Cancel frames/timers, disconnect observers, remove listeners, and revert GSAP on route exit. Reduced motion keeps all text and links immediately available.

## Implementation validation

After scope is chosen: verify desktop/tablet/mobile layouts, cross-page links and anchors, keyboard focus, registration dialog, navbar masks/glass exceptions, marker reveal, any card interactions, reduced motion, offscreen pausing, and route cleanup. Recheck homepage teddy and Realms isolation. Run lint, typecheck, production build, and diff whitespace checks. No build was run for this planning-only document.
