# INFIRALS search appearance

This report compares the live site on 11 December 2026 with the search appearance prepared in the local release candidate.

## Brand search preview

![Illustrative INFIRALS search results showing the favicon, homepage thumbnail, possible sitelinks and About portrait](search-preview/infirals-search-result-preview.png)

This preview uses existing INFIRALS artwork to illustrate placement. Google chooses the result title, snippet, image, and which sitelinks appear for each query. The live result may look different on desktop and mobile. [Google sitelinks](https://developers.google.com/search/docs/appearance/sitelinks) · [Google image previews](https://developers.google.com/search/docs/appearance/google-images#preferred-image)

| Placement | Asset or destination | What the site supplies |
| --- | --- | --- |
| Icon beside the site name | [Yellow INFIRALS icon](../public/assets/brand/infirals-icon.png) | The live homepage links to the square 512 × 512 icon. The icon file returns HTTP 200. [Google favicon guidance](https://developers.google.com/search/docs/appearance/favicon-in-search) |
| Optional homepage result thumbnail | [Yellow INFIRALS logo](../public/assets/brand/infirals-logo.png) | The release candidate uses the existing 1024 × 1024 black logo on yellow. Open Graph, the WebPage’s primary image, and the homepage image entry in the sitemap use the same URL. |
| Links below the homepage result | Esports, Minecraft Guides, Realms, Gaming News and Creators | Each destination already exists. The release candidate adds a direct Minecraft Guides link and uses a descriptive Gaming News label in the existing navigation. The Esports and Realms carousel cards use descriptive links. |
| Optional About result thumbnail | [Deepanshu Sahu (SBlockGamer)](../public/assets/team/sblock.webp) | The release candidate uses this portrait for About’s primary image, social preview and image sitemap entry. It identifies Deepanshu as the founder in the organization data. |
| AI Overview image | Selected by Google when the feature appears | The reference screenshot includes an AI Overview below the organic result. [Google AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) |

### Reference screenshot supplied by the site owner

![GeeksforGeeks search result showing a green favicon, POTD and Practice Problems sitelinks, and a separate AI Overview](search-preview/geeksforgeeks-reference.png)

## Sitemap comparison

| Site | Live XML inventory | What INFIRALS can use |
| --- | --- | --- |
| INFIRALS | One sitemap with 342 unique page URLs, 291 last-modified entries and 120 image references | The local candidate makes this URL an index and adds preferred images for the homepage and About. [Live sitemap](https://infirals.in/sitemap.xml) |
| GeeksforGeeks | A sitemap index with 205 children across articles, quizzes, categories and videos | The candidate groups URLs by content type to make Search Console review easier. [Sitemap index](https://www.geeksforgeeks.org/sitemap_index_new.xml) |
| PC Gamer | The US index contains 223 children, including monthly archives and a dedicated News map | The candidate exposes a rolling News map while it has stories published in the past two days. [Sitemap index](https://www.pcgamer.com/sitemap.xml) · [Google News sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap) |

The candidate keeps the existing sitemap URL as an index for Pages, Guides, Esports, News Archive and Blog. The rolling News sitemap is listed in the index while it has eligible stories. The robots file points crawlers to the index. The existing RSS feed carries recent articles, and the separate llms.txt describes public sections for tools that use it. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Verification and release

See the [SEO audit and page priorities](infirals-seo-audit.md) and [production URL evidence](search-preview/infirals-live-page-audit.csv).

- Live hostname checks returned a single HTTP 308 from www and HTTP variants to the apex HTTPS homepage, which returns HTTP 200. The last signed-in inspection on 11 December showed Google selecting the legacy www URL despite successfully fetching the apex homepage.
- After production deployment, inspect the homepage and About page in Search Console. Confirm that Google selects and indexes the apex homepage. Check the preferred image markup and sitemap processing before requesting a recrawl.
- Track the query **infirals** on mobile and desktop. Record the selected URL, favicon, thumbnail and sitelinks actually observed. [Search Console](https://search.google.com/search-console?resource_id=sc-domain%3Ainfirals.in)
