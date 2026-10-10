# Homepage reference token comparison

Reviewed 2026-10-09. Scope: landing homepage and its shared reference header. Decision: retain current runtime styles; the supplied exports do not establish a clear improvement over the approved homepage.

## Sources

- User-supplied `C:/Users/onoto/Downloads/tokens.json`
- User-supplied `C:/Users/onoto/Downloads/variables.css`
- User-supplied `C:/Users/onoto/Downloads/theme.css`
- Current `src/app/globals.css`, `src/app/home.css`, and browser-computed homepage styles at `http://127.0.0.1:3001/`

These are token exports, not reference component styles or animation definitions. Their descriptions were treated as comparison data rather than instructions to replace the site.

## Findings and decisions

| Area | Export | Current homepage | Decision |
| --- | --- | --- | --- |
| Main palette | Black, white, canvas `#e5e5e5`, mint `#d1ffca`, yellow `#fff100` | Same values | Retain; no visual gain from importing duplicates. |
| Navigation text | Slate `#444444`, medium weight 500 | Computed `rgb(68,68,68)`, weight 500 | Retain. |
| Navigation pill | Named radius 48px; mist surface | Computed radius 48px; intentionally white at the hero, mist in the white surface layer | Retain the user's white starting navbar and partial surface transitions. |
| Font families | SuisseIntl, SuisseIntlCond, SuisseIntlMono names | Arial for homepage body, Inter for header, Anton/Barlow Condensed for display, JetBrains Mono for labels | Retain. No Suisse font files or loading declarations are supplied; importing names alone would produce fallback fonts. |
| Type scale | Fixed 12–130px scale, display line height 0.9 | Responsive type with condensed display headings and tight line height | Retain responsive scaling. Export does not map the size samples to specific homepage components. |
| Paragraph weight | Samples range from 400 to 500 | Regular narrative copy, stronger 600 weight in the three opening principles | Retain hierarchy requested in earlier reference screenshots. Weight changes alone are not demonstrated improvements. |
| Content width | `--page-max-width: 1200px` | Fluid desktop layout with responsive gutters | Retain the explicitly approved fluid homepage width. |
| Button shape | Named range 4–8px; numeric radii include 12px | Homepage buttons use 12px, header CTA uses its own responsive treatment | Retain current touch sizes and shapes. |
| Cards and tags | Generic surfaces/radii | Creator glass cards, colored tag dots, SMP folder panels | Retain the user's custom treatments. Generic tokens do not describe these components. |
| Animation | No motion definitions | Teddy scrub, glass loader, header surface masks, radial fills, folder reveal | No changes; exports cannot improve these behaviors. |

## Browser verification

Computed samples were checked at a 557 × 884 viewport:

- Root canvas, mint, and yellow values matched the export exactly.
- Navigation text: 16px, weight 500, tracking -0.48px, slate color; pill radius 48px.
- Opening principle paragraph: 20px, 25px line height, weight 600.
- Manifesto paragraph: 22px, 28.6px line height, weight 400.
- Homepage button: 15px, 18.75px line height, weight 600, 12px radius.
- Browser `CSS.supports` rejected `gap: 16-24px`, `border-radius: 24-32px`, and `border-radius: 4-8px`. Such strings can be stored as custom properties but are invalid when used as these CSS property values.

No runtime files were changed for this comparison, so no production build or animation regression test was required. This is a token/style audit, not a claim of pixel-perfect equivalence to the reference website.
