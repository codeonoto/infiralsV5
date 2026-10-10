# xStudio content expansion

Added three sections below the existing Coming Soon hero on `/xstudios` only:

1. The idea: creative and technical freelance work for creators, gamers and communities.
2. Planned services: thumbnail design, video editing, website design, Minecraft servers and graphic design.
3. Audience: creators/communities and freelancers/fresh talent, followed by the existing verified community destination.

## Content sources

- `S:/CoreProjects/infiralsV3/components/studio/StudioServices.tsx`: the five original category names and service scopes, already marked Coming Soon in V3.
- `S:/CoreProjects/infiralsV3/components/studio/StudioNarrative.tsx`: content, brands and community-world direction. Removed promises about attention and results.
- `S:/CoreProjects/infiralsV3/components/landing/StudioIntro.tsx`: creators and fresh talent concept. Did not carry forward unconfirmed marketplace rules.
- `S:/CoreProjects/info.md`, section 16: current planned marketplace purpose, audience and separate application status.

No new imagery, pricing, booking flow, testimonials or product functionality added. Existing teddy, animation controls, email availability notice and shared footer preserved. Styles use a CSS Module and the details render on the server.

## About/Creators theme and motion refinement

The three sections now sit within a rounded white chapter using the same `CompanyMotion` and `AboutNavigation` components as About/Creators. The hero pins while the chapter expands from 70% scale to full width, with navbar masks updated through the existing surface event. Thirteen headings, copy blocks, rows and cards use the shared one-time rise reveal. Selected phrases use the existing left-to-right marker treatment. Service rows use pale oversized numbers, gray hover surfaces and yellow edge accents; audience cards use soft gray rounded surfaces.

The wrapper uses `forceMotion={false}`, so it follows the existing site motion preference without changing it. Shared reduced-motion defaults remain available. `coveredBy` is an optional hero visibility enhancement used only by xStudio: its moving text pauses when the white chapter covers it. Scroll frames are coalesced and skipped when rows are offscreen; listeners, observers and pending frames are removed on cleanup. The shared CompanyMotion owns GSAP cleanup.

## Validation

- Desktop 1440×1000 and mobile 390×844 inspected in browser; 320px checked for text overflow.
- Keyboard Enter activates the service anchor. Community CTA uses the existing Discord URL and announces a new tab.
- Browser had reduced-motion enabled; new content remains visible and new hover transitions are disabled. Hero motion retains the user's previously approved behavior. Offscreen hero rows paused when reading services.
- `/xskills` verified to retain only its original Coming Soon region.
- `npm run lint`, `npm run typecheck`, and `npm run build` passed.
- Screenshots: `assets/review/xstudio-expanded-desktop.jpg` and `assets/review/xstudio-expanded-mobile.jpg`.

Refinement validation: desktop and 390px mobile layouts inspected; keyboard section navigation verified; 13 reveal targets and completed chapter scale verified live; all four hero rows paused underneath the chapter. Lint, typecheck and production build passed after the refinement. New screenshots: `assets/review/xstudio-company-theme-desktop.jpg` and `assets/review/xstudio-company-theme-mobile.jpg`.

## Early expansion and ending refinement

- xStudio passes `chapterScroll={0.08}`, `chapterScrub={true}` and `pinUntilCovered` to the shared motion component. Expansion completes over 8% of viewport height after chapter entry, without a delayed scrub catch-up. Verified at a 1000px viewport: entry starts at scroll 39px, ends at 119px; at 130px scroll the chapter is full 1428px client width with no scale transform.
- The explore link underlines its text span only, with a 5px underline offset; its icon and anchor have no bottom border.
- Ending copy is larger and centered, followed by a disabled Coming Soon button with a Phosphor lock icon.
- Both audience cards reuse About's 15px green dot grid, revealed on hover and keyboard focus; transition is disabled for reduced motion without a site opt-in.
- The temporary xStudio-only 100svh footer was subsequently rolled back at the user's request; the normal Coming Soon footer sizing is restored.
- Desktop and 390px mobile inspected; no horizontal overflow. Lint, typecheck and production build passed. Screenshots: `assets/review/xstudio-locked-cta-desktop.jpg`, `assets/review/xstudio-locked-cta-mobile.jpg`.

## Sidebar and audience boundary

The sidebar now contains only The Idea and Services. Its containing grid and divider finish just below the services list. The audience section sits outside that grid across the chapter width, with centered bold editorial headings and taller cards (330px desktop minimum, 300px mobile minimum).

`XstudioSidebar` translates its navigation upward at natural scroll speed once 10% of the audience heading is visible. It batches scroll/resize/surface reads in one frame, only runs while its boundary is visible, and cleans up its observer, listeners, frame and inline transform. Browser verification: heading top 1003.8px at a 1000px viewport gives 0px translation; heading top 943.8px gives -37px translation. Mobile has no horizontal overflow and card heights measured 304px/300px. Lint, typecheck and build passed.

Screenshots: `assets/review/xstudio-centered-audiences-desktop.jpg` and `assets/review/xstudio-centered-audiences-mobile.jpg`.
