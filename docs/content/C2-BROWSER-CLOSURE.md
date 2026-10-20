# C2 local browser closure

19 October 2026. Owner-authorized remaining C2 checks completed in `C:\Users\onoto\.codex\worktrees\a3c0\infiralsV5`. **C2 foundation local acceptance complete; stop for owner foundation review. C3–C6 remain unstarted.** This does not approve real articles or a release.

## What was fixed

- Shared contents progress compared section top to exactly 135px. Native hash scroll landed at 135.31px desktop / 135.02px mobile and left the previous row active. Added 1px subpixel tolerance; regression tests cover fractional landing and reject genuinely later sections. Rendered desktop/mobile now select the destination. C1 Guide/Roundup reuse this control; visual design preserved.
- C2 News catalog accidentally inherited Guides' butter library panel and three narrow columns inside the News feed. Scoped C2 overrides retain approved white News feed and readable two/one-column cards. C1 modules remain unchanged.
- C2 card Read links inherited the outer page's ink colour over dark green buttons. Scoped white link text restores contrast. Browser-computed white on RGB(38,61,52) verified. Original C1 design/source remains preserved.

Changed after initial foundation: `src/components/dev/content-c1/guide-contents.tsx`, `src/components/content/catalog.tsx`, `src/components/content/content.module.css`, `tests/content-c2.test.mjs`, delivery/phase docs and evidence. No new website copy or article claims introduced.

## Actual rendered evidence

[Browser measurements and observations](evidence/c2/browser-checks.json) contain **35 unique page/viewport combinations**, with no document horizontal overflow, exactly one main H1 and one root footer per measured page. Widths: desktop 1440, mobile 390, narrow 320; heights 1000/844. All five approved C1 pages checked at all three widths. C2 directory, News listing, weekly roundup and correction article checked at all three; compact Minecraft/Creator/Esports topics, story article and related-reading guide also exercised. Screenshots are alongside the JSON, named `approved-*` / `foundation-*` with viewport width.

- Desktop Discover Enter opens Blogs/About us/Our Team, Guides/News absent with zero real eligible content. Escape closes and returns focus to Discover. Existing inert tone copies keep the same menu model.
- Mobile navigation opens with Close navigation focused, Escape closes after exit animation and restores Open navigation focus. Selecting BLOGS reaches the legacy Blog and closes the menu. Existing CAREER remains; no proposal-only mobile Team addition. Positive publication/nav states remain isolated module tests, not real published registry entries.
- Search produces a real empty state; keyboard Clear search & filters restores four synthetic records and focuses `guide-search`. Creator plus title sort produces one result; filter query does not alter URL. Counts/reset and pressed state inspected.
- Mobile contents collapse/reopen works with native summary + Enter. Keyboard anchors select Synthetic step / Corrections / Related reading. Passive scroll changes selection/progress while hash stays `#sources` (Sources & evidence 0.627 → Synthetic step 0.484).
- Code and table ArrowRight scroll each by 80px. Code width 332px / content 2899px, table 330px / content 580px; document remains 380px in a 390px viewport. Both have visible 3px sage focus outlines.
- Long titles wrap; code/tables remain inside scroll regions. Guide picture selects `hero-mobile` on mobile and `hero-desktop` on desktop; final related-reading observation confirms both mobile images loaded. Original artwork, captions and crops retained. No generated media or technical-procedure evidence added.
- Current browser reports **OS reduce=true**, existing owner **data-motion=on**. Rendered article has no CSS animations; marker/progress transforms have no transition, marker colour alone uses 0.2s. Existing explicit site-on policy preserved. Browser exposes no system preference emulation, so an OS-toggle/no-owner-override run is not claimed. This capability limit is documented rather than treated as failed C2 behavior; C5 must recheck supported motion policy against final real content.

Representative captures: [final News desktop](evidence/c2/final-news-desktop.jpg), [mobile code focus](evidence/c2/keyboard-code-mobile.jpg), [mobile menu](evidence/c2/mobile-menu.jpg), [desktop Discover](evidence/c2/desktop-discover.jpg), [related reading mobile](evidence/c2/related-reading-mobile.jpg), [approved Guides mobile](evidence/c2/approved-guides-390.jpg).

Early observations captured during Fast Refresh/hydration are retained in JSON. Final-prefixed interactions and settled catalog observations supersede transient snapshots. Initial lazy inline images may show pending at the top of a page; final related-reading images were loaded. No clean-console audit is claimed: Next devtools emitted transient mount/Fast Refresh diagnostics, and the browser's existing injected `bis_skin_checked` attributes caused a hydration warning during server transition. These are distinguished from completed settled interaction checks.

## Worktree and local runtime

Initial preview still came from `S:\CoreProjects\infiralsV5`. [Baseline comparison](evidence/c2/worktree-preview-parity.json) compared 538 source/assets/config files: functional files matched after line-ending normalization; only route-specific `src/app/realms/AGENTS.md` differed. This is a historical **pre-fix** mapping, not final parity with that checkout.

Separate port 3003 navigation failed. The attempted cross-drive dependency junction also produced invalid Next webpack entry paths. Removed only that newly created junction and installed matching lockfile dependencies locally (`npm ci --ignore-scripts --no-audit --no-fund`, 519 packages). No package/lockfile changes. Identified and stopped the exact old port 3001 Next process, then restarted the current worktree on 3001; old checkout files/output untouched. Temporary 3003 process stopped.

The initial worktree dev cache was preserved, not deleted: `node_modules/.cache/infirals-c2-dev-recovery-20261019`. Fresh `.next` preview removed stale compiler-artifact interference. Preview remains available at `http://localhost:3001/dev/content-c1/foundation/news`; screenshot viewport override reset. Other dirty source/recovery/scripts/tests/migrations preserved.

## Final checks and boundary

- 57/57 tests passed (21 C2 + 36 existing regression checks), including actual TOC selection helper.
- Typecheck passed; final isolated webpack production build passed with 44 static pages in `.next-profile-p4`.
- Lint passed with only existing unrelated `scripts/import-profile-game-catalog.mjs:35` unused `source` warning.
- 52 development + 58 production HTTP checks rerun from this worktree. Updated [development](evidence/c2/development-http.json) / [production](evidence/c2/production-http.json) evidence proves zero-body denied HTML/RSC, hidden new nav, legacy Blog canonicals/sitemap and no private/fixture sentinels in 132 client JS files. Temporary production server stopped by its own script.
- Scoped `git diff --check` passed. No staging/commit/push/deploy/provider/DB/auth/mailbox/email/backend/CMS/tracking/automation or real reporting/research. Registry still six private draft reservations, zero eligible real articles; public new routes remain unavailable and nav links hidden.

Next gate is owner C2 foundation review. No remaining C2 implementation defect is known from these checks. C3 content work needs separate authorization; C5 remains the future integrated acceptance of actual approved content, and deployment requires separate authorization.
