INFIRALS V5 mein sirf Content Phase C2 implement karo.

Workspace: S:\CoreProjects\infiralsV5

C1 ke paanchon current designs owner-approved hain. C1 prototype implementation aur owner visual gate complete hain; latest agent desktop/mobile browser evidence pending hai because local browser use was disabled in Work settings. C1 approval finished articles, publishing ya release approval nahi hai. C2 ab is prompt ke through authorize kar raha hoon; C3 ya later phase start mat karna.

Pehle read karo:
- AGENTS.md
- docs/content/REQUIREMENTS.md
- docs/content/PHASES.md
- docs/content/C0-BLUEPRINT.md
- docs/content/C0-GUIDE-BRIEFS.md
- docs/content/C0-SCHEMA-WORKFLOW.md
- docs/content/C0-ACCEPTANCE.md (historical C0 snapshot; latest status PHASES/owner approval se lo)
- docs/content/C1-OWNER-APPROVAL.md
- docs/content/C1-DELIVERY.md
- docs/content/C1-GUIDES-HOME-DELIVERY.md
- docs/content/C1-GUIDE-ARTICLE-DELIVERY.md
- docs/content/C1-ROUNDUP-ARTICLE-DELIVERY.md
- docs/content/C1-GUIDE-REQUEST-DELIVERY.md
- docs/content/C1-LISTINGS-REFINEMENT-DELIVERY.md
- docs/content/C1-MINECRAFT-TOPIC-DELIVERY.md
- docs/content/C1-NEWS-DESK-DELIVERY.md
- Current src/components/dev/content-c1/ components/styles, dev routes and guards.
- docs/design-defaults.md
- src/components/company/company.module.css
- src/components/ui/page-design.module.css
- Inspect the current shared header/footer, routing, search, metadata and sitemap consumers.
- Relevant installed Next.js guides in node_modules/next/dist/docs/ BEFORE coding.

Latest explicit owner decisions override historical descriptions. Inspect current routing/navbar/search/sitemap and dirty checkout before edits; do not assume C0 inspection still matches current code. First give a short scope-to-files/checks mapping, then implement the authorized C2 work without asking again for routine choices. Resolve genuine scope ambiguity explicitly rather than expanding the phase.

Exact C2 deliverables:
1. File-managed, typed content records/schema and reusable blocks/renderers for guides, news stories and weekly roundups. Include title/summary, stable heading IDs, real contributor fields, source/media/evidence fields, state/revision/approval, actual nullable dates, corrections and related IDs per C0. Separate internal records from public-safe output; private notes/drafts must not cross client bundle/RSC boundaries.
2. Implement /guides, /guides/{topic}, /guides/{topic}/{slug}, /news, eligible /news/{desk}, /news/{desk}/{slug} using C0 allowed topics/desks and collision/canonical rules. Unknown, never-published and ineligible/draft slugs return real 404s. Dormant/empty public indices/desks stay unavailable/noindex and unlinked per C0 eligibility; do not invent nested plugin/chapter routes from the C1 learning-path mockup.
3. Use one consistent publication-eligibility/public-projection path for direct pages, generated params, listings, related links, breadcrumbs, search/filter data, metadata/OG/structured data and sitemap. Editorial approval alone is not publication. Validate duplicate IDs/paths, reserved/unsafe slugs, missing publication prerequisites and related-reference errors. Preserve the C0 correction/withdrawal contract without building a publishing service.
4. Preserve the five approved visual designs and original assets while connecting templates to records. New Creator/Esports topic views should reuse the compact topic-page grammar without speculative extra sections. News supports Minecraft, creator and esports stories; weekly roundup is one news format. No redesign of approved pages or public brand chrome.
5. Useful local search/topic filtering/reset/empty states from eligible records only; no external search service or indexable filter-route explosion. Keep the focused Minecraft page minimal; do not restore the removed full filter/pagination panel merely to match Guides home.
6. Prepare Guides/News integration in existing desktop Discover and mobile navigation, preserving Blogs/About/Team/Career and current header interaction/animation. Only new navigation destinations in this phase are Guides/News. Preserve existing destinations; do not silently add other C0 proposal-only parity links. Links become visible ONLY when their public index has eligible real content. With zero eligible articles, hide those new links; no dead menu entries or fake publication to demonstrate them. Implement/test the gated integration now without exposing C1 fixtures.
7. Demonstrate every renderer/state through isolated development-only fixtures or tests. Existing six briefs remain drafts/planning; roundup remains illustrative. Synthetic publication scenarios belong only in isolated tests/dev previews and must never enter the real production registry, public search/metadata/sitemap or shipped client data. Keep original C1 dev/loopback/production isolation intact.
8. Write C2 delivery/evidence docs and update PHASES.md with actual completed/pending status, file inventory, test commands/results and precise stop point.

Content and implementation boundaries:
- Article-facing copy English; planning/handoff Hinglish. Always apply installed Humanizer per AGENTS.md. Research Paper Writing skill remains reserved; do not treat it as a research engine.
- No real article research/writing batch, news reporting, invented bylines/dates/testing/results/quotes or fake stories. C3/C4 work remains unstarted.
- Request/suggestion form and email template stay DESIGN ONLY. No endpoint, registered-user enforcement, auth/profile changes, email sender/outbox, mailbox/ideas@ setup, DB/schema/migration or provider configuration. That is separate future scope.
- No CMS/admin, submissions backend, resources/tools, tracking, automation, external search/index service, live scores or external posting.
- Preserve homepage, Realms, shared SiteFooter, navbar design/animations and all legacy /blog URLs/content/metadata. Use root SiteFooter only.
- Keep Guides/News tokens/fonts/styles scoped. Reuse original/permitted media; new image generation requires asset-plan approval.
- Do not commit, push, deploy, stage or modify live DB/provider state. Preserve unrelated dirty files, recovery scripts, tests and migrations. No reset/clean or repeated cleanup.

Verification:
- Tests must prove draft/private/ineligible exclusion through direct HTTP/RSC and all derived outputs, public projection safety, slug collisions/reserved routes, publication/withdrawal behavior, metadata/sitemap eligibility, filters/reset, conditional navigation and legacy Blog preservation. Use isolated fixtures; no real records marked published for tests.
- Run relevant lint/typecheck and isolated production build; distinguish existing failures/warnings from introduced failures. Preserve active dev-server output; inspect current isolated-build convention rather than deleting .next. Port 3001 local preview is authorized.
- Local browser inspection/screenshots are explicitly authorized for this C2 task and carried-forward C1 checks. Verify desktop/mobile, keyboard/focus, long-title/code/table/image overflow, reduced motion, TOC progress and existing navbar interactions where available. If browser access is disabled, do not bypass it or claim a visual pass: record exactly what remains unverified.
- C2 completion requires its actual functional acceptance; unresolved checks stay pending. Do not equate owner design approval, unit tests or HTTP 200 with full browser/production acceptance.

End with concise Hinglish handoff: scope delivered, files/local preview, evidence/results, open items, confirmation C3+ not started, and next owner review point. Stop at C2 foundation. No later phase or release action.
