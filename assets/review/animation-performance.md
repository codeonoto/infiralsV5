# Animation optimization — 2026-10-08

Installed project skill: `.agents/skills/optimize-web-animations`, from MengTo/Skills `agent-skills/codex/optimize-web-animations`.

## Changes

- SMP cards no longer request four unnecessary animation frames on every scroll when none is hovered or focused. Active cards coalesce updates and skip unchanged fan positions.
- Header performs geometry reads before writes and skips unchanged glass/mask values. The existing partial surface-color clipping stays intact.
- Creator tilt consumes the latest pointer once per frame; pending frames are cancelled on pointer exit, motion-preference changes, and unmount.
- Service carousel cancels its RAF while the document is hidden, resumes without accumulating hidden time, and exposes `data-animation-active` on its viewport. Existing intersection/pause/reduced-motion gating remains.
- Homepage Lenis ticker detaches in hidden documents and is removed on unmount.

## Live evidence

Local site: http://127.0.0.1:3001/ with #realms, #creators and #services anchors; route cycle / → /realms → /.

Baseline and final desktop samples (1280 × 720) at top, creators/middle, and footer all reported 0 offscreen running CSS animations. Scan includes elements and ::before/::after, ignores empty/none animation names and zero durations. Mobile 390 × 844 also reported 0 and no horizontal overflow.

Carousel runtime marker became true in view, false after Pause, and false offscreen. Play resumed it. Hidden-document cancellation was source-audited, not simulated by monkey-patching browser visibility. Mobile navigation opened/closed normally; SMP gallery keyboard focus remained functional.

Sampled home image count remained 31; canvases and iframes remained 0 before and after the route cycle. Total element counts varied 794–798 around development tooling and GSAP mounting; this single bounded cycle does not establish absence of memory leaks. No heap measurement or FPS/CPU benchmark was performed. The dormant Three.js scene components are not mounted on this home route and were not changed.

Fresh console error sample was empty. Lint, TypeScript and production build passed. Build needed normal filesystem permissions to resolve the Windows workspace path; the sandboxed attempt was denied by Windows. Git checks unavailable: workspace is not a Git repository.

Preview: animation-optimization.jpg.
