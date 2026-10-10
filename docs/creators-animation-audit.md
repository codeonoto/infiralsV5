# Creators animation audit — 2026-10-09

Scope: `/creators`, using `.agents/skills/optimize-web-animations/SKILL.md`. Homepage, navbar masks and other routes were not redesigned.

## Verification boundary

Browser access became available after user approval. Live checks used the Codex browser at 1440×900 and 390×844, with a temporary application-side probe that was removed afterward. The original motion-off preference and normal viewport were restored. This is a bounded development-session audit, not a production benchmark or proof of leak-free operation.

## Live results

- Hero, creator roster, application ticket and mobile samples reported zero running offscreen Web Animations. A separate mobile computed-style scan, including pseudo-elements, found no CSS keyframes running. Hero floating animations ran at the top and paused at the roster/ticket.
- The visible SBlock badge reported active; the other six reported inactive. With motion disabled, all seven reported inactive. Keyboard Enter flipped the mobile ID and updated its pressed state.
- Initial canvases: 14; untouched badge and drag buffers remained 1×1. Visiting the application ticket added its one lazy shader canvas, giving 15. Returning to the hero retained that expected mounted canvas without adding more.
- Two client-side returns from About restored 14 canvases each. Leaving Creators removed all seven badge markers; About had four canvases belonging to that route. DOM counts on return were 1627 and 1628, a one-node variation in development UI rather than accumulated badge canvases.
- Idle heap samples were 24.48 MB and 24.81 MB. Route-return samples were 27.55 MB and 29.09 MB; the mobile badge sample was 29.66 MB. These short samples do not exclude a heap leak: development caches, instrumentation and garbage-collection timing were not isolated.
- Mobile document width was 378px inside a 390px viewport, with no horizontal overflow. Runtime warning/error logs were empty during the sampled session.
- Frame callbacks were inconsistent: most five-second samples gave 2–4 callbacks/second with approximately 1003ms frame gaps; one mobile sample reported 255 callbacks/second. This browser session cannot provide a credible display-FPS benchmark. No numerical speedup is claimed.

## Findings and changes

- ID badges previously allocated their full local canvases, strap textures and physics state on mount, including below-the-fold badges. They now initialize on first intersection or direct interaction. Hidden/offscreen resize rebuilds are deferred until visible again. Reduced-motion badges still render a settled static ID on first visibility.
- High-refresh RAF callbacks could redraw an unchanged simulation when the fixed-step accumulator had not advanced. Drawing now runs only after a physics step; the existing 120 Hz simulation and continuous visible swing are retained.
- Idle local/drag canvases begin with 1×1 buffers. Drag buffers return to 1×1 on release; local canvases and texture buffers are explicitly released during effect cleanup.
- Hidden-tab/offscreen/lost-capture gestures now release drag state and the overlay without flipping the ID. Pointer capture, observers, listeners and RAF are cleaned up; the animation-active debug attribute is removed on cleanup.
- Channel-name fitting now reuses one measurement context per effect rather than creating a new canvas on every resize fit. Font-ready disposal guarding and observer cleanup remain.
- The application ticket's GPU texture mounts within 300px of the section rather than at initial page load. The installed Paper shader implementation already observes visibility, pauses offscreen/hidden-document animation and disposes on unmount, so no duplicate animation driver was added.

## Existing behavior retained

- Hero floating cards pause offscreen/when the document is hidden and cancel their animations on cleanup. Hover tilt batches updates through RAF and clears pending frames/styles.
- Badge physics pauses offscreen, caps elapsed time on resume and respects motion preferences. Both resting and dragged ribbons use the same textured renderer, clipped starting edge and scrollbar-aware viewport dimensions. The drag portal remains below the navbar.
- Ticket hover interpolation stops once settled and clears its pending frame, listeners and observer. Motion-disabled mode renders a static texture.
- YouTube stats refresh only while visible, clear their hourly timer, abort requests when hidden/offscreen and clean up on unmount.
- Company GSAP/ScrollTrigger context and paragraph/reveal observers are reverted/disconnected on cleanup. The section sidebar batches scroll updates and stops them while its chapter is offscreen.

## Checks

Lint, TypeScript and the production build pass. Live offscreen gating, mobile overflow, keyboard flip, motion-off behavior and bounded client route cleanup were checked. Detailed drag geometry, hidden-tab resume, sustained heap retention and real display FPS were not independently quantified in this pass.
