# C1 — Guides home redesign

Owner ne Guide Article aur Roundup Article ke baad Guides home redesign aur latest refinements authorize kiye. Scope local C1 development prototype hi hai. Latest owner direction earlier lavender hero, featured-world section aur static learning-path section ko supersede karti hai. Request section design-only hai; see [latest request/copy delivery](C1-GUIDE-REQUEST-DELIVERY.md).

Latest compact request form and matching Minecraft/News listings: [delivery](C1-LISTINGS-REFINEMENT-DELIVERY.md). 36 checks passed; owner visual review pending.

Preview: http://localhost:3001/dev/content-c1/guides (root `/dev/content-c1` bhi same view).

## Current design

- Hero aur “Choose your next chapter” library ab same warm butter `#fcf5e2` family mein hain. Left hero mein compact collection label, supporting line, stronger three-line heading, useful project examples aur primary/outline actions hain. Layered topic-card composition retained.
- “Start with a world of your own” featured section removed. Existing approved article artwork/assets preserved; koi image generation nahi hui.
- Owner-liked six pastel cards ka treatment retained: coloured topic strip, inset pastel media, white full-wrapping copy aur honest availability. Only first Java SMP outline has a preview link; other five articles unwritten/planned hain.
- Static topic-path section replaced with member guide-request form and sandboxed email preview. Proposed shared suggestions inbox: ideas@infirals.in. Sending disabled; backend/DB later, as explicitly clarified by owner.
- Closing ka “Find your starting point” action removed. Roundup outline button retained. Earlier underlined actions replaced with outline treatment. Circular icon badges and scoped green/Nunito family retained.
- Curved white/sage section joins, straight shared SiteFooter join. Koi duplicate footer nahi. Guide/Roundup layouts retained; latest Humanizer pass changes their prose. Shared navbar component, homepage, Realms aur Blog source untouched.

## Local library interaction

`GuidesLibrary` C1-only client island hai; hero content Server Component mein hai; request form separate local client island hai. Search title, summary, focus aur topic ko case-insensitively match karta hai; multiple words all match hone chahiye. Topic pills show pressed state/counts. Availability (all/outline available/not written), collection/title sort, reset/clear and no-results state functional hain. Reset Topic row ke far right/card ke andar hai. Requested disclosure paragraph removed; C1 overlay/status labels retained. Radix themed dropdowns, visible labels, polite result count aur scoped focus styles included.

Pagination six matching records per page render karti hai. Left/right change par results heading focus hota hai; search/filter/sort par page 1 reset hota hai. Bounds clamped hain, first/last-page controls disabled. Abhi exactly six actual briefs hain, so default is Page 1 of 1 and both arrows disabled. More than six authorized fixtures honge toh new sets automatically available honge. Pagination tests ke synthetic records sirf test file mein hain; UI mein fake additional articles nahi daale.

Files: `guides-home.tsx`, `guides-home.module.css`, `guides-library.tsx`, `guide-library-model.ts`, `guide-home-briefs.ts`, all under `src/components/dev/content-c1/`. This is explicitly requested local prototype behavior; C2 production registry, routing/search integration or publishing foundation start nahi hua. No backend, URL query integration, persistence, mail sending, providers, bespoke effects/timers or tracking added.

Responsive CSS review: search stacks above selects under 1000px, selects stack below 400px, topic pills wrap; library remains three/two/one columns. Request form stacks below 700px. Long titles uncapped/wrapping. Controls have at least 44px hit areas; reduced-motion disables the existing button colour transition. Rendered responsive/keyboard pass remains pending.

## Verification — 19 October 2026

- `npm run typecheck`: passed.
- Focused ESLint (components/model/fixtures/tests): passed. `npm run lint`: zero errors, same unrelated unused `source` warning at `scripts/import-profile-game-catalog.mjs:35`.
- `node --test tests/guide-library.test.mjs tests/guide-request-email.test.mjs tests/content-c1-isolation.test.mjs tests/navbar-panel-tone.test.mjs`: **33/33 passed**. Includes nine new model/component-event tests: 13 synthetic records produce 6/6/1, no missing/duplicate IDs, bounds, search intersections, sorting without input mutation, empty/reset, live control handlers and focus callbacks. Three extra email rendering/escaping tests pass. Small hook host verifies event wiring; this is not browser-rendered evidence.
- Isolated `npm run build -- --webpack` with `MEMBER_PROFILE_ISOLATED_TEST=yes` and `MEMBER_PROFILE_TEST_DIST=yes`: passed, 42 static pages. Active dev output not replaced. No deployment.
- [Selected palette contrast](evidence/c1/guides-home-redesign-contrast.json): 27 solid-surface text pairs, minimum **4.676:1**. Covers updated hero and active/inactive/input/placeholder controls. Not a complete rendered accessibility audit; disabled controls are not included.
- Local development HTTP check: port 3001 preview returned 200 with noindex/no-store; new hero/search/pagination present, removed feature/closing action absent. This confirms server response, not rendered appearance. [Check record](evidence/c1/guides-home-library-checks.json).
- Current browser attempt returned **Local browser use is disabled in Work settings**. Fresh desktop/mobile screenshots, visual fidelity, overflow, native keyboard traversal/focus appearance and responsive rendering are **pending**. Earlier screenshots show previous designs only. No browser setting changed or alternate automation used.

Status: **implementation and code checks complete; fresh browser verification and owner Guides home visual approval pending**. Guide/Roundup approvals remain separate. C2 start nahi hua. No commit, push, deployment, external posting, automation, live DB/provider changes or cleanup/reset.
