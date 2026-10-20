# C1 Minecraft topic page: focused redesign

19 October 2026. Owner ne kaha Minecraft page Guides home ki copy na lage; har page ki apni identity ho aur sirf required sections hon. This direction supersedes the earlier Minecraft design in [listing delivery](C1-LISTINGS-REFINEMENT-DELIVERY.md). Other C1 views were not redesigned in this refinement.

Preview: http://localhost:3001/dev/content-c1/minecraft

## Current layout

Only two content regions: compact sage topic header, then the actual guide choices. Full landing-page hero, overlapping hero notes, shared search/filter/sort/pagination panel and separate closing CTA section removed from this route.

- Header: All guides back link, Minecraft/Java Edition outlined anchor to the guide section, plain topic heading, one-line introduction and actual two-brief count.
- Dominant first-server card: existing original landscape, Start here/outline labels, actual first-server brief title/summary, compact planned-coverage tags and one working outline action. Testing-not-performed status retained.
- Smaller Next guide card: Paper plugins brief, pastel plugin motif, actual title/summary and unwritten status. No fake article link or unnecessary disabled action.
- Wide screens use an asymmetric main-guide/next-guide layout. Below 900px the second card becomes a horizontal row; below 500px it stacks. Same Nunito family and green functional controls keep brand continuity, while sage header, compact hierarchy and reading order distinguish this topic page from Guides home.

C1-only server component `minecraft-guides.tsx` and scoped `minecraft-guides.module.css` own the design. `content-listings.tsx` re-exports it for the existing preview selection. Two existing brief fixtures reused; no new guide, claim, author, date, research or test result invented. Original image remains on development-gated artwork URLs. No new image generation.

Humanizer process applied to the short topic introduction and card labels. Existing brief titles/summaries preserved. Guide/Roundup Article, Guides home/request form, News listing design, shared header/footer source, homepage, Realms and Blog unchanged by this refinement. Root SiteFooter remains the only footer.

## Verification

- Typecheck and focused ESLint passed. Full lint: zero errors, same unrelated unused `source` warning at `scripts/import-profile-game-catalog.mjs:35`.
- 36 existing isolation/library/form/email/navbar regression checks passed. The optional Minecraft-scoped library component regression remains preserved; the revised topic route no longer renders that client library. No new static-layout tests added.
- Isolated webpack production build passed, 42 static pages; active dev output preserved.
- All five local C1 routes returned HTTP 200 with noindex. Minecraft response contains compact header, first/next-guide cards, original artwork and real local outline link; its search, page controls and closing banner are absent.
- [Selected contrast pairs](evidence/c1/minecraft-topic-contrast.json): 10 solid text/surface pairs, minimum 5.068:1. Not a complete rendered accessibility audit.
- Current browser call returned **Local browser use is disabled in Work settings**. Fresh desktop/mobile screenshots, actual viewport cropping/overflow/focus and visual fidelity remain pending. No screenshot or browser visual pass claimed.

Implementation/code checks complete; owner Minecraft visual approval pending. C2 not started. No auth/backend/DB, sending, providers, automation, commit, push, deployment, posting or cleanup/reset. Existing dirty changes, previous components/tests/recovery/evidence preserved.
