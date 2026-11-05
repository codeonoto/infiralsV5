# Google indexing audit — 5 November 2026

## Scope and evidence
Owner authorized Google SEO audit, retirement of V3 results and submission of current pages. Search Console domain property `infirals.in` was accessible in the owner's signed-in browser. Search-engine site queries returned no results in the research tool; this was not treated as proof of no indexing.

## Verified live checks
- robots.txt and sitemap.xml return HTTP 200; robots allows public crawling and points at the current sitemap.
- All 53 sitemap page URLs returned HTTP 200, with matching self-canonical URLs and no robots noindex meta detected in the returned HTML. This does not establish ranking, rendered mobile performance, or content factual accuracy.
- www legacy requests end at the non-www host. `/studio` reaches `/xstudios`; `/realms/spirals-mc` reaches `/realms`.
- `/vault`, `/arcade`, `/events`, `/contact`, `/apply`, `/privacy-policy`, `/terms-of-service` return real 404 responses. The first five have no current page at those exact paths. Legal aliases should eventually receive permanent redirects to `/privacy` and `/terms` to preserve old inbound links.

## Search Console findings and completed actions
The Page Indexing report is stale: last update 23 October 2026, showing 12 indexed / 50 not indexed (7 noindex, 31 discovered, 11 crawled-not-indexed, 1 duplicate). These are historical report counts, not a fresh V5 crawl.

Existing nine prefix removals from 23 October are already Temporarily removed: `/vault`, `/contact`, `/events`, `/earn`, `/sign-in`, `/realms/spirals-mc/builds`, `/realms/spirals-mc/verify`, `/realms/spirals-mc/vote`, `/realms/spirals-mc/player/`.

Submitted additional prefix removal requests for `/arcade` and `/apply`. Both visibly showed Processing request, dated 5 November 2026. The dialog explicitly includes www/non-www and HTTP/HTTPS variations. These paths also return 404, supporting permanent retirement after recrawl. Existing current pages sharing V3 URLs were not removed; that would hide current content too.

Resubmitted `https://infirals.in/sitemap.xml`; Google displayed Sitemap submitted successfully. Sitemap report shows Success, 53 discovered pages, submitted 5 November 2026. This submits discovery signals for all current sitemap pages; it does not guarantee indexing.

Homepage URL Inspection says URL is on Google / Page is indexed. A fresh request-indexing action was started; final result recorded below when available.

## Follow-up and limits
Google decides crawl/index timing; submissions do not instantly replace search results. Temporary removals last about six months; retain real 404/410 for retired pages or appropriate redirects for moved equivalents. Do not block retired pages in robots.txt, as Google needs to recrawl their responses. No domain-wide removal was submitted. No production deployment or broad content rewrite performed.

Primary documentation: https://support.google.com/webmasters/answer/9689846 and https://support.google.com/webmasters/answer/10351509 .

Local screenshots (ignored operational evidence): `output/qa/seo-20261105/removals.png` and `output/qa/seo-20261105/sitemap-submitted.png`.

Individual homepage recrawl did not produce an Indexing requested receipt: Google exposed a reCAPTCHA frame after the live eligibility test. No CAPTCHA was completed and this individual request is not counted as submitted. The successful sitemap submission remains the completed bulk discovery action. Search Console tab was retained for owner follow-up.
