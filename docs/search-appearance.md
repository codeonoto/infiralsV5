# INFIRALS search appearance

Search copy is maintained in `src/content/search.ts`. Page metadata uses this copy for HTML descriptions and social previews. The homepage also identifies INFIRALS through WebSite and Organization structured data.

Primary navigation and the main sitemap entries follow: **Realms → Creators → Esports → xStudio → xSkill → Blogs**. Store remains accessible through the footer and its existing URL. URL paths remain `/xstudios`, `/xskills` and `/blog`; display labels do not require URL changes.

## Editorial direction

Use concrete subjects and distinct descriptions for each page. Avoid vague promotional language, keyword stuffing and unsupported achievements. The Realms description identifies the servers as closed. Esports teams, xStudio services and xSkill courses remain plans. A natural editorial tone does not imply that a human writer authored this copy.

## Favicon

The existing black INFIRALS mark sits on a full yellow square. `src/app/icon.png`, `src/app/apple-icon.png`, `public/assets/brand/infirals-icon.png` and the favicon ICO sizes were checked: backgrounds are opaque yellow, with no white padding. Google may crop the square to a circle; the yellow background extends to the crop boundary. Next.js file conventions publish the app icons automatically, and the root metadata also supplies the stable public PNG URL.

## After publishing

1. Deploy the V5 changes to `https://infirals.in`.
2. In Google Search Console, inspect the homepage and the six primary URLs. Run a live test and request indexing of the updated pages.
3. Submit or confirm `https://infirals.in/sitemap.xml` in Search Console.
4. Check old V3 URLs individually. Redirect only when V5 has a genuinely equivalent page; otherwise retain a proper 404 or 410 response. Do not send unrelated pages such as Vault to a new product page.
5. Allow Google to recrawl the site. Neither the exact description nor the number or order of sitelinks is guaranteed.

Google guidance: [sitelinks](https://developers.google.com/search/docs/appearance/sitelinks), [descriptions](https://developers.google.com/search/docs/appearance/snippet), [favicons](https://developers.google.com/search/docs/appearance/favicon-in-search), [site names](https://developers.google.com/search/docs/appearance/site-names).

Sitemap entry order supports a readable site inventory; it is not a Google sitelink ordering control. Search Console submission and indexing requests must be performed through an authorized account; local code changes do not perform those actions.
