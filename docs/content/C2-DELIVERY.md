# C2 foundation delivery

19 October 2026. **C2 foundation implementation and local acceptance complete; owner foundation review point par stop.** Fresh supported browser checks ab complete hain: 35 page/viewport combinations, keyboard/navigation/search/TOC/overflow checks and three scoped fixes. Latest [browser closure, final results and capability limits](C2-BROWSER-CLOSURE.md) authoritative hain. Earlier implementation/evidence snapshot below retained hai. **C3–C6 start nahi hue.** Koi real article, C0 brief ya illustrative roundup publish nahi hua.

## Current public behavior

- Six C0 canonical paths private draft reservations hain. Title/body/contributor/action dates/approvals absent hain; brief text docs mein hi hai. C1 fixture data real registry se import nahi hota.
- Zero eligible records: `/guides`, `/news`, every topic/desk, six reserved articles aur unknown/nested paths real 404 + noindex return karte hain. Discover/mobile mein naye Guides/News links hidden hain. Existing Blogs/About/Team/Career destinations preserved; proposal-only mobile Team parity add nahi ki.
- Future file-based publication ko exact revision/fingerprint editorial approval **and separate release authorization**, actual dates, contributor consent, factual/evidence/rights review aur type-specific prerequisites chahiye. State `approved` alone public nahi hai. Invalid public record build/registry validation fail karta hai.
- Same registry public projections direct pages, static params, cards, search/filter, related links, breadcrumbs, metadata/OG/Twitter/JSON-LD aur sitemap drive karti hain. Query filters client-local hain; extra filter routes/sitemap entries nahi bante.
- Internal identity references, source verification notes, rights records, private evidence logs, editorial decisions, pending correction body aur review notes public props mein allowed nahi hain. Client ko cards/TOC entries aur header ko two booleans milte hain.
- Correction candidate private rehti hai; original approved public revision available rehti hai. Released material correction original publication date retain karti hai, actual update date/public note show karti hai. Formerly published withdrawal body remove karke safe plain-text 410 notice deta hai; unknown/never-published URL 404. Explicit alias decisions reserve old paths and allow one 308 to eligible canonical; collisions rejected. Yeh file contract hai, publishing service nahi.

## Design and local review

Approved five C1 routes/layout copy/styles/assets retained. One unchanged decorative SVG `Landscape` shared module mein extracted hai; original Roundup uses that same function. C2 templates existing scoped C1 CSS modules, fonts, backdrop, contents progress, cards, curves, topic grammar aur root SiteFooter reuse karte hain. Public pages have data-driven headings/bylines/dates/sources instead of prototype labels. Creator/Esports topics compact Minecraft grammar follow karte hain. No invented learning-path child routes. Design-only request form/email C1 preview mein retained; public submission flow added nahi hai.

- Approved designs: `http://localhost:3001/dev/content-c1/guides`, `/minecraft`, `/guide`, `/news`, `/roundup`.
- Synthetic foundation: `http://localhost:3001/dev/content-c1/foundation/guides`.
- Fixture navigation covers three guide topics, guide article, News stories across desks, weekly roundup and a released correction. All block types exercised: paragraph/link, H2/H3, ordered/unordered list, step, code, image, callout, table, source and related reading. Search/reset/empty scenarios have component-handler tests. Lifecycle scenarios use isolated test records.
- Foundation fixtures use existing C1 development + loopback proxy/page guards, noindex/no-store metadata and development-only artwork endpoint. Their synthetic dates/identities/results/approvals are labelled fixtures and never real registry entries. Production requests to their paths return empty 404s.

**Historical browser limit, now superseded:** initial C1 Guides and C2 synthetic directory accessibility snapshots succeeded, then Work settings blocked local browser use. No browser setting changed and no alternate automation used. Owner subsequently enabled access; [C2 browser closure](C2-BROWSER-CLOSURE.md) records completed fresh checks. OS-toggle emulation remains unavailable; actual OS-reduce + explicit owner-on policy was inspected, with no global policy change. C5 remains future integrated acceptance of actual real content.

## Files

| Files | Purpose |
| --- | --- |
| `src/lib/content/types.ts`, `schema.ts` | Separate public DTOs and internal typed editorial record |
| `src/content/editorial/records.ts` | Server-only six draft path reservations; no finished copy |
| `src/lib/content/policy.ts`, `registry.ts` | Validation, exact approval/release gates, nested allowlist, lifecycle and derived public inventory |
| `src/lib/content/discovery.ts`, `metadata.ts`, `routes.tsx` | Local filtering/nav helpers, canonical metadata, shared route rendering and JSON-LD |
| `src/components/content/blocks.tsx`, `catalog.tsx`, `pages.tsx`, `content.module.css`, `landscape.tsx` | Reusable reading/listing templates, controls and approved decorative SVG |
| `src/app/guides/page.tsx`, `[topic]/page.tsx`, `[topic]/[slug]/page.tsx` | Guide route family; eligible static params and real not-found behavior |
| `src/app/news/page.tsx`, `[desk]/page.tsx`, `[desk]/[slug]/page.tsx` | News route family; no empty/dormant desk exposure |
| `src/app/layout.tsx`, `sitemap.ts`, `src/components/site-header.tsx` | Server-derived nav eligibility and sitemap additions; legacy content retained |
| `src/proxy.ts` | Narrow content pre-stream 404/410/308 branch + matcher; existing auth/profile and C1 guards retained |
| `src/components/dev/content-c2/fixtures.ts`, `preview.tsx` | Isolated synthetic scenarios and local review navigation |
| `src/app/dev/content-c1/[[...view]]/page.tsx` | Foundation subview loaded after independent original development/loopback guard |
| `src/components/dev/content-c1/roundup-article.tsx` | Import identical extracted decorative landscape; approved layout unchanged |
| `tests/content-c2.test.mjs` | Policy, projection, lifecycle, routes/metadata/sitemap, SSR blocks, controls and nav tests |
| `scripts/check-content-c2-http.mjs` | Read-only local HTTP/RSC + production client sentinel checks; owns/stops temporary port 3002 server |
| `docs/content/evidence/c2/*.json`, this document, `PHASES.md` | Actual evidence and review boundary |

## Verification

Installed Next dynamic routes, async params, static params, notFound, metadata and sitemap docs read before coding. About defaults/C1 deliveries and current routing/header/footer/Blog/sitemap/proxy inspected. Humanizer mark/rewrite/claim check applied to new website controls/template prose; synthetic scenarios explicitly labelled. React best-practices review: server-first renderers, narrow client catalog island, no new fetch/effect/timer/listener, existing cleaned-up TOC hook retained, semantic labels/pressed states/live results, native select, scoped focus/overflow guards. Source review is not rendered accessibility proof.

| Command/check | Actual result |
| --- | --- |
| `npm run typecheck` | Passed; final isolated build also runs TypeScript |
| `node --test tests/content-c2.test.mjs tests/content-c1-isolation.test.mjs tests/guide-library.test.mjs tests/guide-request-email.test.mjs tests/navbar-panel-tone.test.mjs` | 56/56 passed: 20 C2 + 36 preserved regression checks. Transpiled module/component-handler/SSR tests, not full browser tests |
| `npm run lint` | Passed, zero errors; one pre-existing unrelated unused `source` warning at `scripts/import-profile-game-catalog.mjs:35`. Initial new test-harness lint issues corrected before final run |
| `MEMBER_PROFILE_ISOLATED_TEST=yes`, `MEMBER_PROFILE_TEST_DIST=yes`, `npm run build -- --webpack` | Isolated `.next-profile-p4`, 44 static pages. First sandbox attempt failed fetching Google Fonts DNS; approved network-access retry passed. No font substitution or `.next` deletion |
| `node scripts/check-content-c2-http.mjs` | 52 development checks passed, including seven C1/C2 preview responses with noindex. [Evidence](evidence/c2/development-http.json) |
| `node scripts/check-content-c2-http.mjs --production` | 58 local built-production checks passed: HTML/RSC draft/dormant/unknown/preview 404 zero bodies, four Blog paths/canonicals/sitemap entries retained, new nav hidden, root RSC private sentinel exclusion. 132 production client JS files scanned for private/fixture sentinels, none found. [Evidence](evidence/c2/production-http.json) |
| `git diff --check` on shared modified integration files | Passed (Git line-ending notices only) |

The HTTP script initially hit sandbox localhost EACCES; authorized access retry passed. Build/HTTP checks operate locally; no deployment or hosted-provider proof is claimed. Synthetic publication/correction/withdrawal/alias paths are tested via actual modules and Response stubs, not by publishing test records into production. Real production HTTP proof uses the six actual ineligible reservations. No before/after visual parity claim.

## Stop point

### Browser access retry after owner permission

19 October 2026: owner explicitly authorized completing every remaining C2 check and stated browser access was allowed. Restored CUA documentation and attempted the existing local preview's accessibility snapshot. Tool still returned `Local browser use is disabled in Work settings`. This is an application access blocker despite chat authorization. No screenshot or interaction check ran on this retry; previous pending desktop/mobile/focus/navigation/overflow/TOC/reduced-motion checks remain pending. No browser setting was changed or alternate browser automation used. No application code changed on this retry; passing code/build/HTTP evidence above is from the preceding implementation run, not rerun here.

C2 foundation local acceptance complete; stop for owner review of the typed publication contract and isolated templates. Final evidence: [C2 browser closure](C2-BROWSER-CLOSURE.md), 57 tests, typecheck/lint/build, 35 rendered combinations, 52 development and 58 production HTTP checks. No known C2 implementation defect remains from these checks. Owner editorial approval, real content, C5 acceptance and production readiness are separate gates. C3 guide research/writing and C4 reporting require separate authorization.

No request backend, auth/DB/schema/migration change, mailbox/email transport, CMS, tracking, automation, provider configuration or external posting added. No reset/clean, staging, commit, push or deployment. Existing dirty files/recovery scripts/tests/migrations preserved; no full pre/post hash audit claimed. Initial implementation kept the existing dev process/output. Final worktree verification restarted the identified preview process with output preserved; exact runtime/recovery details are in [browser closure](C2-BROWSER-CLOSURE.md). The check script stops its own temporary production server.
