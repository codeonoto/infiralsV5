# Guide Article — reference analysis and next prototype direction

19 October 2026. Owner requested one page at a time, starting with Guide Article, replacing its font/center/sidebars and bringing cheerful illustrated editorial treatment. This supersedes the Apple-inspired visual direction for **Guide Article only**. Other C1 views retain their current appearance. This document is a concrete design/asset plan, not article approval, a content registry change or C2 authorization.

Owner subsequently approved this plan. Implementation and verification: [Guide Article delivery](C1-GUIDE-ARTICLE-DELIVERY.md). Planning-time statements below are historical.

## Five supplied references

| Reference | Observed design mechanism | INFIRALS application |
| --- | --- | --- |
| 1: Flinks article | Wide narrative illustration before article; white reading region; large visual-to-text transition; clean geometric sans; quieter side information | Scene above the headline; restrained reading column below; no giant decorative title above an icon placeholder. Illustration remains separate from technical screenshots |
| 2: LVKA editorial | Large landscape photograph; white article plane slightly overlaps its lower edge; clear title/body hierarchy; secondary column set apart from prose | Small overlap at image-to-title transition. Preserve full-width page; do not reinstate an outer rounded site card. Right rail supports next reading rather than competing with the article |
| 3: Vila das Oliveiras | Ochre, deep green, pale warm surface; large organic transitions; illustrations continue across section boundaries; serif-led brand display | Borrow warm/cool colour balance, landscape transitions and illustration continuity. Avoid its small widely tracked body copy and excessive dark/ochre backgrounds around instructions |
| 4: Lisa Glanz | Actual illustrated characters/objects, sketch texture, storybook palette, scalloped edges and layered foreground/background | Original Minecraft-server learning scene, botanical/world details and occasional illustrated section break. Avoid generic circles/blobs as the principal artwork. No copying characters, lettering, branding or recognizable composition |
| 5: Riverwalk | Rounded friendly sans, cream/seafoam/sage palette, calm vertical rhythm, organic crops, gentle wave boundaries | Softer sentence-case headings, calm prose, small illustrated rails and wave transition between introductory area and reading section. Keep technical content on white |

The screenshots do not establish exact font identities. Nunito Sans below is a selected visual match, not a claim that the referenced sites use it. Colour values below are design choices informed by images, not asserted sampled brand values.

## Typography decision

Use **Nunito Sans** throughout the Guide Article subtree only, with no global font replacement. Official specimen: https://fonts.google.com/specimen/Nunito+Sans . Existing IBM Plex Mono remains for code. Owner explicitly requested a different font for this article; this is a scoped exception to About typography, not a change to shared defaults.

| Use | Desktop | Mobile |
| --- | --- | --- |
| Article title | 48px / 1.12, weight 800, tracking -0.025em, sentence case | 34px / 1.18 |
| Section heading | 29px / 1.25, weight 750, sentence case | 25px / 1.28 |
| Body | 18px / 1.75, weight 400, max 66 characters | 17px / 1.75 |
| Intro | 21px / 1.6, weight 500 | 19px / 1.6 |
| Sidebars | 13px / 1.55; headings 14px weight 750 | 14px / 1.6 |
| Metadata/captions | 12–13px / 1.6 | 12–13px / 1.6 |

No condensed uppercase article headings, no handwritten body font, no type mixing from all five references. Exact line wrapping and contrast must be browser checked after implementation.

## Palette and composition

- White reading plane `#ffffff`; warm surrounding surface `#fffdf8`.
- Ink `#253a35`; secondary `#53615b`; links/focus `#255b56`.
- Seafoam `#b7dde0`, sage `#e1e8cd`, peach `#f7d9bc`, muted ochre `#e6b95c`, small coral details `#d57c61`.
- Rich green only in selective illustration/navigation emphasis, not behind long technical paragraphs. Small labels always use dark text on light accent surfaces.
- Full-width scene under the preserved shared navbar, approximately 360–420px desktop / 220–260px mobile. Important subject kept in center crop; decorative surroundings can crop. No text baked into artwork.
- Title, breadcrumb, intro and actual/pending metadata sit below the image, aligned with the center reading column. White plane overlaps the image base by about 24px, without an outer site card, heavy shadow or rounded frame.
- Initial learning-path overview gets a seafoam-to-white illustrated/wave transition; standard instruction sections use quiet spacing and occasional small motif. Avoid repeating decorative waves between every step.
- Code/table/screenshot blocks remain plain, legible and accurately labelled. Decorative artwork is not testing evidence.

## Three-column reading layout

At >=1280px, center the reading region with fluid gutters: **left 180px / center minmax(0,700px) / right 230px**, gaps 32px, total about 1174px. Larger screens add breathing room outside; they do not stretch paragraph length. This content-width constraint is for reading, not an outer page card.

**Left rail: On this page only.** Current document section anchors, subtle vertical guide line, visible hover/focus. Sticky below shared navbar; max-height accounts for viewport, with its own scroll only if needed. No full course tree, share icons, byline or promotional blocks here. Proposed active-section indication belongs to scoped preview interaction, not a public navigation foundation.

**Center: article.** Breadcrumb/title/intro/metadata, short scope note, overview or current chapter body, steps, code, tables, evidence, sources and corrections. Complete C0 nine-section technical outline remains available in the C1 representative article so density is not lost. A new course overview is not silently substituted for that accepted C1 density requirement.

**Right rail: continue learning.** Current position in learning path; one primary next-guide treatment; compact chapter outline with nested plugin children. Names are planning labels until researched. No invented reading time, completion percentage, numbered completed lessons, contributor, version/date or tested badges. Unwritten destinations are labelled planned and not linked to fake articles.

At 1024–1279px: center + narrower left contents; next-guide panel follows the article. Below 1024px: one column, collapsible On this page before prose; continue-learning panel after article. No desktop sidebars squeezed into mobile. The C1 control remains bottom-left and closed by default.

## Proposed Minecraft learning hierarchy — planning only

The user's requested structure is larger than C0's two Minecraft briefs. Preview the hierarchy now; do not expand the approved publication batch, create public routes, or claim finished child guides. Stable route/content-model decisions remain later-phase work and need reconciliation with C0.

```text
Build a Minecraft server — series overview
  What kind of server are you building?
  Hosting paths, budget considerations and the learning sequence

  1. Hosting and domain setup
     Choosing a hosting path
     Provisioning/access basics
     Domain and DNS concepts

  2. First server and core configuration
     Java/server/client compatibility
     First boot, EULA and safe access
     Properties, whitelist, first join, stop and backup

  3. Plugins and permissions
     Safe plugin installation and rollback
     WorldEdit — proposed individual guide
     WorldGuard — proposed individual guide
     LuckPerms — proposed individual guide
     AuthMe — conditional proposed guide; not a universal requirement

  4. Advanced setup
     Staging and update strategy
     Performance diagnosis with actual measurements
     Crossplay/proxy architecture when applicable

  5. Launch checks and maintenance
     Restore verification, access review and recovery notes
```

These are editorial labels, not installation/hosting advice. No host purchase, DNS/provider change, plugin endorsement, compatibility or authentication-mode guidance is performed/asserted here. In particular, AuthMe is an owner-mentioned planning candidate; need/compatibility must be assessed for the chosen server authentication model. It is not a default recommendation to weaken account verification. WorldEdit/WorldGuard/LuckPerms likewise need exact maintainer sources/versions and evidence later.

Interaction proposal: overview shows the whole sequence; a chapter shows its own On this page on the left and its next relevant chapter on the right; a plugin sub-guide shows sibling plugins in a collapsed subsection of the right path. Breadcrumb reveals parent context. No sidebar should confuse a section anchor with another article.

## Concrete artwork plan — approval required before generation

Two original raster assets, one coherent illustrated world. No image generation performed in this planning pass.

**A. Guide hero, landscape, opaque, 2400×900 target export.** Original editorial illustration of a small block-built multiplayer world in progress: a cozy spawn pavilion, terraced land, winding river, server equipment interpreted as a small workshop, two tiny generic builders placing/signposting a path, trees and a distant bridge. Hand-drawn contours, soft gouache/pencil texture; seafoam sky, sage foliage, peach structures, ochre details, deep-green ink. It should communicate building/connecting a world rather than present a product screenshot. No Minecraft character skins, logos, source-reference characters, copied graffiti, brand marks, readable text, version claims or fabricated dashboard. Keep pavilion/workshop in central safe region; landscape edges can crop at mobile widths. Wide calm foreground supports a white organic transition into the article.

**B. Matching transparent illustration strip.** A winding riverside trail with a little block-built signpost, reeds, sapling and bridge detail. Used sparingly in page gutters and at one introduction/learning-path divider. It must be artwork with meaningful objects and contours, not coloured circles/blobs. Transparent original, dark ink details readable on warm white, no text. Mobile can omit gutter decoration without losing information.

Store originals + exact prompts/manifest under `assets/content/c1-guide/` after approval. Optimize separate desktop/mobile crops; deliver only through development-gated preview assets, not a public publishing registry. Choose implementation after reading installed Next font/image docs. Native SVG/CSS can provide simple wave/scallop edging; complex narrative illustrations should come from the approved raster plan.

## Implementation and evidence boundary

This pass: five images inspected; detailed reference, typography, spacing, sidebar, hierarchy and original-asset plan prepared. No new artwork generated, dependencies added, guide procedures tested, source articles researched, or public routes created. Existing live local C1 is not yet changed to this new illustrated direction. Earlier C1 screenshots show previous iterations.

After asset-plan approval: implement Guide Article only with scoped font/styles and approved artwork; retain complete representative technical outline; demonstrate series hierarchy without fake finished articles; capture desktop/mobile and verify focus, article measure, sticky rails, overflow, reduced motion, cropping, contrast and noindex/production exclusion. Keep other views, Home/navbar/Realms/Blog/footer unchanged. Owner visual review remains a separate gate. C2 not started; no commit/push/deploy/provider/DB/external posting.
