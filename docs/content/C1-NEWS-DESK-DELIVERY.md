# C1 broader News desk and Minecraft outline control

19 October 2026. Owner clarified: News mein variety ho sakti hai; esports roundup poora News page nahi hai. Unique page hierarchy aur unnecessary sections removal requested. Minecraft / Java Edition label ko outline button treatment requested. Scope C1 local prototype only.

Previews: http://localhost:3001/dev/content-c1/news and http://localhost:3001/dev/content-c1/minecraft

## News layout

News ab dedicated editorial desk hai, Guides home hero ya Minecraft guide-card layout ki repeat nahi:

- Compact warm-paper masthead: “Gaming news & updates.” and planned Minecraft/Creators/Esports coverage labels. Labels are informational, not dead filter controls.
- Main Latest stories area with honest unpublished empty state. No invented events, announcements, dates, authors or fabricated variety cards.
- Smaller sidebar for the existing esports weekly-roundup format preview. Esports label belongs to this one format; News heading/coverage are broader. Working `/dev/content-c1/roundup` link retained.
- Old calendar/newspaper hero collage, Sunday stamp, separate edition archive and closing guide CTA removed. No new search/filter controls for an empty feed.
- Shared Nunito and warm pastel family retained through compact editorial rules, lighter background and orange-red roundup actions. Main feed/sidebar stack below 800px. Root SiteFooter remains the only footer.

`news-home.tsx` and scoped `news-home.module.css` own the design. `content-listings.tsx` now re-exports the separate Minecraft/News components. Prior CSS/assets/evidence preserved. No new raster images, public routes, content registry, Discover integration or publication flow.

## Minecraft control

“Minecraft / Java Edition” now uses a green outlined pill with 44px hit area, keyboard focus from the scoped page controls, and a real `#minecraft-guides` target. It jumps to the existing guide choices with a 125px scroll offset. Other Minecraft content/layout retained.

## Writing and scope

Humanizer applied to new English page copy: clear coverage labels and literal empty-state/format descriptions, with development/unpublished status preserved. Broader News coverage recorded in REQUIREMENTS.md as the owner's clarification. No research skill, reporting or article publication started. Guide Article, Roundup Article, Guides home/request form, shared navbar/footer source, homepage, Realms and legacy Blog untouched in this refinement.

## Verification

- Typecheck and focused ESLint passed. Full lint: zero errors, same unrelated unused `source` warning at `scripts/import-profile-game-catalog.mjs:35`.
- 36 existing isolation/library/form/email/navbar regression checks passed. No static-layout tests added; these checks do not prove rendered News fidelity.
- Isolated webpack build passed, 42 static pages; active development output preserved.
- All five C1 routes returned HTTP 200 with noindex. News response includes broad headline, three coverage labels, Latest stories and roundup link; removed hero/archive/closing CTA absent. Minecraft outline anchor and matching target present.
- [Selected contrast](evidence/c1/news-desk-contrast.json): 12 solid text/surface pairs, minimum 4.984:1. Not a full rendered accessibility audit.
- Browser attempt returned **Local browser use is disabled in Work settings**. Fresh desktop/mobile screenshots, rendered keyboard focus/hash scrolling, viewport overflow and visual fidelity remain pending.

Implementation and code/HTTP checks complete; owner visual approval pending. No C2, backend/DB, auth, email, provider, automation, commit, push, deployment, external posting or cleanup/reset. Existing dirty and recovery work preserved.

## Owner-approved baseline and navbar follow-up — 19 October 2026

All five C1 page designs subsequently received owner visual approval, as recorded in `C1-OWNER-APPROVAL.md`; the earlier pending-owner status above is historical. Owner ke small follow-up par News listing navbar ka inherited green tint warm paper/peach controls, orange-red accents, matching coin border aur near-black warm wordmark se replace kiya. Rules News root tak scoped hain; shared navbar source, geometry aur animation unchanged.

21 existing navbar/isolation checks passed. News local preview returned HTTP 200 with `noindex, nofollow, noarchive` after the CSS change. Fresh rendered browser verification remains unavailable because local browser use is disabled in Work settings. No new screenshot claim. C2 start nahi hua.
