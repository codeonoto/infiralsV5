# INFIRALS search appearance

Search copy is maintained in `src/content/search.ts`. Page metadata uses this copy for HTML descriptions and social previews. The homepage also identifies INFIRALS through WebSite and Organization structured data.

The navigation links directly to the live [xSkill learning site](https://xskill.infirals.in/). Until INFIRALS has an xSkill landing page, `/xskills` redirects to the live site and stays out of the INFIRALS sitemap. xSkill publishes its own sitemap at `https://xskill.infirals.in/sitemap.xml`.

## Editorial direction

Use concrete subjects and distinct descriptions for each page. Avoid vague promotional language, keyword stuffing and unsupported achievements. The Realms description identifies the servers as closed. INFIRALS esports teams and xStudio services remain in planning. xSkill offers CBSE and computer science study resources today.

## Favicon

The existing black INFIRALS mark sits on a full yellow square. `src/app/icon.png`, `src/app/apple-icon.png`, `public/assets/brand/infirals-icon.png` and the favicon ICO sizes were checked: backgrounds are opaque yellow, with no white padding. Google may crop the square to a circle; the yellow background extends to the crop boundary. Next.js file conventions publish the app icons automatically, and the root metadata also supplies the stable public PNG URL.

## After publishing

1. Deploy the V5 changes to `https://infirals.in`.
2. In Google Search Console, inspect the homepage and the updated hubs. Check the Google-selected canonical for the homepage and request a crawl after the deployed changes pass the live test.
3. Check each host’s sitemap status in Search Console. Confirm that the xSkill sitemap processed successfully and that `/xskills` resolves to the intended live destination.
4. Check old V3 URLs individually. Redirect only when V5 has a genuinely equivalent page; otherwise retain a proper 404 or 410 response. Do not send unrelated pages such as Vault to a new product page.
5. Allow Google to recrawl the site. Neither the exact description nor the number or order of sitelinks is guaranteed.

Google guidance: [sitelinks](https://developers.google.com/search/docs/appearance/sitelinks), [descriptions](https://developers.google.com/search/docs/appearance/snippet), [favicons](https://developers.google.com/search/docs/appearance/favicon-in-search), [site names](https://developers.google.com/search/docs/appearance/site-names).

Sitemap entry order supports a readable site inventory; it is not a Google sitelink ordering control. Search Console submission and indexing requests must be performed through an authorized account; local code changes do not perform those actions.

## SEO baseline on 6 December 2026

Work through the checks below in priority order.

1. **Google indexing and homepage canonical.** The Page indexing report dated 30 November showed 10 indexed and 356 excluded URLs, including 334 discovered but unindexed. URL Inspection showed that the homepage was fetched on 5 December and Google selected `https://www.infirals.in/`. Live checks show that `www` and the HTTP variants each redirect in one hop to `https://infirals.in/`. After release, confirm those signals in a live inspection of both homepage versions and request another crawl of the preferred URL.
2. **Sitemaps and crawlable links.** Search Console processed the 344-URL INFIRALS sitemap successfully. All 344 URLs returned `200` with a self-canonical and no `noindex` in the live crawl. An additional 23 linked public paths had no `4xx` or `5xx` responses. The 11 initially unlinked article candidates were each reachable through existing crawlable pagination. The xSkill sitemap returned valid XML with 984 unique URLs on its own host. A sample of 27 returned `200`, declared self-canonicals and allowed indexing. Search Console accepted the xSkill homepage crawl request and sitemap resubmission. Google could retrieve the XML in a live test, and the Sitemaps report still showed `Couldn't fetch` when checked after submission.
3. **Event structured data.** Search Console reported missing `location` on BMPS 2026. The local fix uses `WebPage` and `BreadcrumbList` for tournament pages whose event date or physical venue is unavailable. Physical event markup still needs a verified street address for Google’s Event feature. Recheck BMPS 2026 and a sample of physical events after release. [Google Event requirements](https://developers.google.com/search/docs/appearance/structured-data/event)
4. **Mobile speed and rendering.** The live homepage recorded 6.7 s LCP in a mobile Lighthouse lab run. The loader text was the LCP element. The local production build bypasses the loader on mobile and preloads the smaller teddy poster. Its mobile lab run recorded 1.9 s LCP with the teddy poster as the LCP element. These runs use different hosts. Repeat the test on production after release and track field LCP, INP and CLS when Search Console has enough data. Check the remaining main templates for image size, responsive layout and Google-rendered content.
5. **Titles, headings and search intent.** The live sitemap crawl found one `H1` per page and no missing `alt` attributes on the images it parsed. Guides and News now have descriptive titles in the local build. Use `/guides/minecraft` for Minecraft server setup and management queries, `/news` for current gaming and esports coverage, `/esports/bgmi/events` for completed BGMI tournaments, and the live xSkill domain for CBSE and computer science study queries. Review ranked queries by page before changing article titles or consolidating content.
6. **Content, links and tracking.** The Search Console window from 5 September through 4 December showed 66 clicks and 139 impressions. The Links report showed 10 external links and Manual actions showed no issues. Use Search Console for search performance and the existing first-party admin traffic report for onsite traffic. Build a query and competitor baseline before selecting quick wins. Prioritize tournament pages that can add verified standings, stage context and primary sources, and guides that can answer a distinct setup or troubleshooting question. Google Business Profile is applicable only if INFIRALS has an eligible in-person operation. [Google Business Profile eligibility](https://support.google.com/business/answer/13763036)
