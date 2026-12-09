# Footer quotes and pet stickers

This is the mapping used by the xSkill preview checkout on localhost. Edit this table to plan changes, then apply the chosen text and sticker IDs in [site-footer.tsx](../src/components/site-footer.tsx).

## Shared footer by page

| Page | Route | Theme key | Quote, first line | Quote, accent line | Sticker ID |
| --- | --- | --- | --- | --- | --- |
| Home and shared default | `/` | `main` | Good games bring us together. | What we make keeps us here. | `home` |
| xSkill | `/xskills` | `xskill` | A good explanation gives you | somewhere to start. | `study` |
| Creators | `/creators` | `creators` | Start with something you wish | someone had made. | `creators` |
| xStudio | `/xstudios` | `studio` | Give the rough idea | room to grow. | `studio` |
| Store | `/store` | `store` | Good gear should | feel like yours. | `store` |
| News | `/news` and news articles | `news` | The score tells you what happened. | The story tells you why. | `home` |
| Guides | `/guides` and guide articles | `guides` | A clear next step | makes all the difference. | `home` |
| Blog | `/blog` and blog posts | `blog` | Some ideas stay with you | long after the game ends. | `home` |
| About | `/about` | `company` | A community grows when | people keep showing up. | `company` |
| Careers | `/careers` | `careers` | The best work starts | with something you care about. | `careers` |
| Account | `/account` and its shared-footer subpages | `account` | Take your time. | Make this space yours. | `account` |
| Privacy | `/privacy` | `legal` | Your information deserves | clear answers. | `legal` |
| Terms | `/terms` | `legal` | A fair community starts | with clear rules. | `legal` |

The first URL segment selects the quote and theme. A section's nested pages inherit that section's row. Other pages that use the shared footer inherit Home. The singular `/xskill` URL redirects to `/xskills`. News, Guides and Blog articles keep their section's quote. Their footer colors and pet palette follow the article accent. The table shows the listing page's default artwork and the fallback for articles with a neutral accent.


## Pet artwork library

One pet sits beside the quote. Each illustration carries one INFIRALS mark on a collar badge or scarf.

| Artwork ID | Pet | Pose and prop | Palette | Preview |
| --- | --- | --- | --- | --- |
| `home` | Biscuit | Varsity jacket and game controller | Mustard | [home.webp](../public/assets/footer-pets/single/home.webp) |
| `study` | Pip | School cardigan and plain olive notebook | Cocoa | [study.webp](../public/assets/footer-pets/single/study.webp) |
| `creators` | Miso | Utility jacket and camera | Plum | [creators.webp](../public/assets/footer-pets/single/creators.webp) |
| `studio` | Loop | Chore jacket and small architectural model | Bottle green | [studio.webp](../public/assets/footer-pets/single/studio.webp) |
| `store` | Scout | Canvas jacket and wrapped parcel | Cinnamon | [store.webp](../public/assets/footer-pets/single/store.webp) |
| `company` | Moss | Apron, garden shell and watering can | Warm olive | [company.webp](../public/assets/footer-pets/single/company.webp) |
| `careers` | Scout | Field jacket and compass | Olive sage | [careers.webp](../public/assets/footer-pets/single/careers.webp) |
| `account` | Miso | Knit sweater and small picture frame | Indigo | [account.webp](../public/assets/footer-pets/single/account.webp) |
| `legal` | Ink | Blazer and folded envelope | Slate | [legal.webp](../public/assets/footer-pets/single/legal.webp) |
| `article-violet` | Ink | Reporter jacket and open notepad | Violet | [article-violet.webp](../public/assets/footer-pets/single/article-violet.webp) |
| `article-rose` | Loop | Correspondent jacket and folded newspaper | Rose | [article-rose.webp](../public/assets/footer-pets/single/article-rose.webp) |
| `article-blue` | Miso | Blue-teal jacket and field guide | Blue and teal | [article-blue.webp](../public/assets/footer-pets/single/article-blue.webp) |
| `article-green` | Moss | Sage scarf and open field journal | Green | [article-green.webp](../public/assets/footer-pets/single/article-green.webp) |
| `article-amber` | Scout | Reporting jacket and folded clipping | Amber | [article-amber.webp](../public/assets/footer-pets/single/article-amber.webp) |

[Original PNGs and prompts](../assets/footer-pets/single/manifest.json)

## Editing the mapping

1. **Change a quote** in `homeEditorial` for Home and the default, or in `footerEditorial` for a named section. Keep the two strings. The second uses the accent color and italic styling.
2. **Swap a sticker** in `footerPets` using the theme key in the first table. For example, `xskill: "article-rose"` would use Loop with the newspaper on xSkill. `articlePetForAccent` selects the palette for individual articles. A theme with no entry uses `home`. Privacy and Terms currently share `legal`, so adding a sticker for that theme affects both pages.
3. **Add a sticker** by putting a transparent WebP in [public/assets/footer-pets/single](../public/assets/footer-pets/single) and using its filename without `.webp` as the ID. Keep the original artwork and prompt in [assets/footer-pets/single](../assets/footer-pets/single). Check the quote and artwork together on desktop and mobile.

## Separate footers

| Route | Footer text and sticker |
| --- | --- |
| `/esports/about` | Separate footer with “Play. Create. Learn with INFIRALS!” and no pet sticker. |
| Other `/esports` routes | Compact footer with legal links and Back to top. |
| `/realms` | Uses [RealmsFooter](../src/components/realms/realms-footer.tsx) with its own navigation. |
| `/auth`, `/account/profile/edit`, `/admin` and its subpages, `/u/…` | Footer omitted. |
