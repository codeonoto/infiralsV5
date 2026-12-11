# INFIRALS SEO audit and release notes

11 December 2026 · Production baseline and local release candidate

The three workflows from the reel were a technical crawl, a search-intent and content review, and an audit of free backlink placements. The production crawl covered all 342 URLs in the live sitemap and 21 Guides and News pagination URLs. The [page-by-page CSV](search-preview/infirals-live-page-audit.csv) records the HTML evidence and next check for every sitemap URL. The [search appearance guide](infirals-search-preview.md) shows the intended image placements alongside the supplied GeeksforGeeks screenshot.

## Ready for release

- The existing `/sitemap.xml` becomes an index with five child sitemaps for Pages, Guides, Esports, News Archive and Blog. The optional `/sitemap-news.xml` uses original publication dates and appears in the index while articles from the past 48 hours are available. Older stories stay in the archive. [Google News sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap)
- `robots.txt` advertises the index. Child maps preserve eligible public URLs, actual editorial dates and image URLs. Login, account, admin, preview and profile routes stay out. RSS publishes recent articles, and `llms.txt` documents the public sections and source conventions. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- The homepage uses the existing yellow INFIRALS logo for its optional search thumbnail. About uses Deepanshu Sahu’s founder portrait and identifies him in Organization data. The approved homepage layout carries clearer links to existing destinations. Minecraft Guides names Java SMP and Paper in its title and intro. Realms links directly to the setup guide. [Google sitelinks](https://developers.google.com/search/docs/appearance/sitelinks) · [Preferred images](https://developers.google.com/search/docs/appearance/google-images#preferred-image)
- Production build, focused ESLint, 42 targeted tests and 285 local content release checks passed. The five core child maps contained 59 unique URLs in the local build without a production database. The 342 entries in the live flat sitemap group into 14 Pages, 45 Guides, 203 Esports, 75 News Archive and five Blog URLs. The live counts include database-backed content. Live parity will need checking after deployment. The Content C2 suite still has eight baseline failures.

## Live evidence

| Check | Observed |
| --- | --- |
| Availability and canonical | All 342 URLs returned HTTP 200. Their canonical URLs matched the visited URL, including equivalent homepage forms with and without the trailing slash. |
| Page markup | Every sitemap URL had one H1, a title, a description and an Open Graph image URL. There were no exact duplicate titles or descriptions in the sample, and no `noindex` directives. |
| Sitemap metadata | 291 entries had `lastmod` and 120 had an image. Core pages can supply a date when a significant change has a reliable timestamp. |
| Internal links | Eleven articles had no incoming link from the first 342 HTML documents. Following the 21 pagination URLs found crawlable links to all eleven. The CSV records the source pages. |
| Structured data | JSON-LD blocks parsed as JSON. Rich-result eligibility requires separate Google validation. |

Search Console last showed sitemap **Success** and **342 discovered URLs** on **11 December**. The apex homepage passed the live fetch while Google’s indexed record still selected `https://www.infirals.in/`. The legacy host returned a one-hop HTTP 308 to the apex. Coverage on **7 December** was **21 indexed and 347 unindexed**, including **323 discovered and currently not indexed**. These are dated property totals with a different scope from the sitemap. In the 10 September–9 December report, Search Console showed **83 clicks and 174 impressions**. [Search Console](https://search.google.com/search-console?resource_id=sc-domain%3Ainfirals.in)

## Page priorities

| Priority | Public page or section | What to check or improve |
| --- | --- | --- |
| 1 | [Homepage](https://infirals.in/) | Confirm Google selects the apex. Track the actual branded result for `infirals`, including its displayed image and sitelinks on mobile and desktop. |
| 1 | [About](https://infirals.in/about) | Verify the deployed founder portrait in visible content, metadata and the sitemap. Link back from official public profiles that show the same name and role. |
| 1 | [Minecraft Guides](https://infirals.in/guides/minecraft) and [Java SMP setup](https://infirals.in/guides/minecraft/java-smp-server-setup) | The guide already explains versions, local join and restoration. Run the steps and add the exact tested Paper, Java and client builds, with original join, whitelist and restore screenshots. Link the setup, plugin stack and backup articles where readers make those decisions. [Paper setup](https://docs.papermc.io/paper/getting-started/) · [Minecraft Java server help](https://help.minecraft.net/hc/en-us/articles/360058525452) |
| 1 | [BGMI](https://infirals.in/esports/bgmi), [BMPS 2026](https://infirals.in/esports/bgmi/events/bmps-2026) and [BGIS 2026](https://infirals.in/esports/bgmi/events/bgis-2026) | The live titles gave the event names and the descriptions led with dates and organizers. Verify the final table, winner, points and stage source. The candidate has logic for winner-aware titles and descriptions when published result data supports them. Check the title and first visible result after deployment. [BMPS comparison](https://www.talkesport.com/wiki/bgmi/bmps/2026/) · [BGIS comparison](https://www.talkesport.com/wiki/bgmi/bgis/2026/) |
| 2 | [Esports](https://infirals.in/esports), game hubs, calendar, archives and rankings | Check next fixtures and latest completed results against official sources. Show the coverage date and tournament stage. Validate event markup for venues with the required data. [Google Event guidance](https://developers.google.com/search/docs/appearance/structured-data/event) |
| 2 | [Gaming News](https://infirals.in/news) and its four desks | Give each story a sourced finding, visible byline and publication date. Link old patch stories to an updated release when useful. Check the rolling News map on the next fresh publication. |
| 2 | [Realms](https://infirals.in/realms) | Verify attribution for archived builds and clips. Correct public listings that still invite players to join the closed server. |
| 2 | [Creators](https://infirals.in/creators) | Verify the application path, channel links and published statistics. Link back from owned long-form videos about the community or a collaboration. |
| 2 | [Guides](https://infirals.in/guides), [Creator Guides](https://infirals.in/guides/creator) and [Esports Guides](https://infirals.in/guides/esports) | Add current screenshots, required versions and a reproducible outcome for each walkthrough. Link related articles from the sections where readers need them. |
| 3 | [Blog](https://infirals.in/blog) | Link each post to its strongest related guide or story. Review profiles and evidence where posts make empirical claims. |
| 3 | [xSkill](https://infirals.in/xskill) | Track the INFIRALS launch page and the separate learning site independently. Verify each CTA against the available study features. [xSkill site](https://xskill.infirals.in/) |
| 3 | [xStudio](https://infirals.in/xstudios) and [Store](https://infirals.in/store) | Revisit when there is a confirmed launch date, service listing or product. The current pages signal planned or coming soon. |
| 3 | [Careers](https://infirals.in/careers) and role pages | Confirm every role is open and has a working application path, eligibility and dates. Remove expired job markup. [Google JobPosting guidance](https://developers.google.com/search/docs/appearance/structured-data/job-posting) |
| Maintenance | [Privacy](https://infirals.in/privacy) and [Terms](https://infirals.in/terms) | Keep the footer links accessible and update the content when policy or account behavior changes. |

## Free backlinks

Five live source pages already link to the homepage. Search Console’s last Links report showed an empty sample. Signed-in editing access was unavailable in this session, so new external placements are pending. [Search Console Links report](https://support.google.com/webmasters/answer/9049606)

| Placement | Destination | Evidence and next edit |
| --- | --- | --- |
| [INFIRALS on LinkedIn](https://www.linkedin.com/company/infirals/) | [Home](https://infirals.in/) | Verified Company Website link. Ready as is. |
| [MinecraftServers.org](https://minecraftservers.org/server/684240) and [TopG](https://topg.org/es/servidores-de-minecraft/server-679724) | [Realms archive](https://infirals.in/realms) | Both link to Home and show Spirals MC offline. Correct the old join language and use the archive link where the owner can edit the listing. |
| [Minecraft Server Buzz](https://minecraftserver.buzz/servers/spirals-mc) and [Minelist](https://minelist.io/spirals-mc) | [Realms archive](https://infirals.in/realms) | Both link to Home and contain old join language. Use each site’s supported owner or feedback workflow to correct it. |
| [INFIRALS Discord Discovery](https://discord.com/servers/infirals-859756738126938142) | [Home](https://infirals.in/) | The public profile still invites people to the closed SMPs. Update the description and verify the link renders to signed-out visitors. |
| [INFIRALS YouTube](https://www.youtube.com/@infirals) and [SBlockGamer](https://www.youtube.com/@SBlockGamer) | [Home](https://infirals.in/) and [Minecraft Guides](https://infirals.in/guides/minecraft) | Check existing channel links first, then use the profile links and relevant long-form video descriptions. [YouTube link formats](https://support.google.com/youtube/answer/13748639) |
| [SBlockGamer’s Spirals MC video](https://www.youtube.com/watch?v=7mHdiea7szk) | [Realms archive](https://infirals.in/realms) | The video is listed in the INFIRALS archive. Its current YouTube description was unavailable during the audit. |
| Plugin maintainers and tutorial authors | Exact [Minecraft guide](https://infirals.in/guides/minecraft) | Earn an editorial reference to a tested tutorial when it covers a gap in the plugin’s current docs. [Chunky project documentation](https://github.com/pop4959/Chunky/wiki/Pregeneration) |
| Tournament organizers and partners | Exact [Esports results page](https://infirals.in/esports) | Use the final results permalink when the organizer wants a source-backed record for their audience. |

### Placement copy

- **Spirals listing or video** “Spirals MC ran from July 2025 to May 2026 and is now closed. Explore the community builds, videos and server history in the INFIRALS Realms archive.” [Archive link](https://infirals.in/realms)
- **Discord public profile** “INFIRALS is an Indian gaming community. Meet gaming creators, follow esports results, and explore our Minecraft server archive.” [Homepage link](https://infirals.in/)
- **Minecraft setup video** “Setting up your own Java SMP? This guide covers choosing a Paper build, testing a local join and restoring a backup.” [Setup guide link](https://infirals.in/guides/minecraft/java-smp-server-setup)

The backlink work prioritizes accurate listings, managed profiles and relevant editorial references. [Google link spam policy](https://developers.google.com/search/docs/essentials/spam-policies#link-spam)

## Production verification

The repository requires an explicit deployment request. After production deployment, fetch the index and its children, compare counts by section, check both preferred images, and inspect the apex and priority pages in Search Console. Record Google’s selected canonical, indexed URLs, clicks and impressions for the branded query and the priority guides and events.
