# Approved article-cover integration

19 October 2026. Owner-approved covers are now attached to all seven private article-review pages and their listing/related cards. This is a local visual update after C6; publication state, approved editorial text and contributor decisions are unchanged.

## Result

- Six original generated guide covers and one owner-supplied-photo-derived SOUL illustration saved under assets/content/article-covers, with approval/provenance manifests.
- Seven WebP exports at 1920x720, about 119-214 KB. Original PNGs retained. [Export sizes and hashes](evidence/covers/exports.json).
- src/content/editorial/covers.ts maps approved media to private review DTOs. The existing C2 article renderer and reusable card renderer show them; cards without a cover retain their existing topic icon. The review directory reuses existing catalog controls and approved fonts/theme.
- Guide/news article banners use an 8:3 canvas at desktop and mobile sizes. The owner-requested follow-up masks the image lower edge into the curve itself; the separate spacer is removed. Cards and related cards use the same approved artwork. Illustration captions remain readable below the curved image.
- All artwork remains behind the independent development + loopback endpoint guard and proxy. No file was placed in public/. No eligible public article, navigation entry, sitemap/metadata image or release authorization was added. Six guide r2 and news r2 text fingerprints still match historical approval/review manifests.

## Current review

http://localhost:3003/dev/content-c1/review lists all seven cards. Click any card for its article cover and related reading. Port 3003 is the checker-owned selected-worktree development preview, bound to 127.0.0.1 and using .next-profile-p5, left running for owner review. The existing port 3001 process/output was untouched. Next added two local .next-profile-p5 type include entries to the previously clean tsconfig.json for this isolated preview; they do not enable any hosted feature.

Current worktree: C:/Users/onoto/.codex/worktrees/a3c0/infiralsV5. The older C6 pre-cover inventory remains historical; these new files/hashes and the current delivery must be reconciled into the exact candidate at an explicitly authorized future release. Private-cover DTOs are not publication authority: a future public record must bind its final media/rights and approval to the then-current revision.

## Verification

- 69/69 content, preview isolation, route, historical fingerprint, card/SSR and cover-access tests passed. New tests check all seven actual WebP exports plus development/host restrictions and unknown-path denial.
- Typecheck passed; final isolated webpack build passed with 44 static pages in .next-profile-p4. Full lint passed with one pre-existing unused-source warning; final touched-file lint clean. React review: server-only media map, narrow client card props, existing lazy/eager image loading, labelled/decorative media as appropriate, no new effect/fetch/timer or publication bypass. Humanizer applied to alt/disclosure copy.
- [68 development checks](evidence/covers/development-http.json), including seven real private image responses, and [80 production checks](evidence/covers/production-http.json), including empty 404 denial of all seven new image paths. Existing public draft exclusion, HTML/RSC and client-payload checks retained. Temporary production server on 3002 stopped. --covers checker mode saves separate evidence; C5 historical outputs remain untouched.
- [Browser measurements](evidence/covers/browser.json): all seven article covers loaded at 1440 and 390px, one 320px smallest-size article check, seven directory cards, related-guide artwork, successful card-to-article navigation, visible illustration disclosure and no document overflow in these observations. Temporary viewport override reset. Supported smoke only; manual article/workflow testing remains owner-deferred.
- [Mobile proof](evidence/covers/article-cover-mobile.png), [card proof](evidence/covers/article-cover-cards.png), [preservation](evidence/covers/preservation.json).

## Rights and release boundary

Generated guide illustrations are concepts, not screenshots, procedural testing or first-hand event evidence. Original character/skin references were supplied by the owner. SOUL artwork is an AI-assisted adaptation of the owner-supplied image: source-photo reuse rights have not been independently established and remain a public-release clearance input. Owner creative approval is recorded without inventing a license. No live stream, uploads, provider/DB/auth/email changes, staging, commit, push or deployment. Credits TBD and publishedAt/release null remain unchanged.

## Owner UI cleanup - 19 October 2026

Removed the yellow private-review notice and its All drafts/article-ID navigation strip from the shared review component. Existing article breadcrumbs, byline/status and factual/evidence disclosures remain. Curved the actual guide/news photo using a responsive SVG mask and removed the spacer/duplicate guide wave. Desktop 1280 and mobile 390px checks confirm the strip is absent, assets load, captions remain readable and there is no document overflow. Typecheck, touched-file lint and 5 focused privacy/fingerprint/asset tests passed. No article state, approval or public gate changed.
Final isolated webpack build passed (44 static pages). [Updated desktop proof](evidence/covers/curve-cleanup-desktop.png).

Owner follow-up: removed the visible AI-generated illustration caption from the six guide covers. Alt descriptions and internal asset provenance retained; news adaptation attribution remains unchanged.


## Later owner presentation update — 19 October 2026

The owner also requested removal of the SOUL cover's visible AI-assisted adaptation caption. The private cover projection now has an empty caption for all seven images; descriptive alt text and original/source provenance remain recorded. No artwork regeneration, permission claim or publication authorization was added. The SOUL header, article formatting and official team assets are documented in [Editorial polish delivery](EDITORIAL-POLISH-DELIVERY.md).
