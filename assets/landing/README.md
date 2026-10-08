# Landing assets

Current production assets are served from `public/assets/landing/`. Retain editable originals for artwork still used by the site.

- Hero: `/assets/landing/animated-teddy-current.mp4`, supplied as `kling_20261008_VIDEO_animate__a_5660_0.mp4` on 2026-10-08. Existing pointer and keyboard seeking are unchanged. Superseded hero videos have been removed.
- [Creator profiles](creators/README.md): verified channel banners, logos, subscriber snapshots and social-link provenance.
- [Service illustrations](services/README.md): Minecraft, esports and events teddy artwork.
- [SMP gallery](smp/README.md): user-supplied server portraits.
- [Biome illustrations](biomes/README.md): four active SMP cover landscapes.
- [xStudio mockup](mockups/XSTUDIO.md): current MacBook screen artwork and yellow logo overlay.
- [Gaming artwork](gaming/README.md): images retained for existing routes and components, including social-preview imagery.

Original brand source: `public/brand/infirals-original.png`. The site renders its traced vector via `src/components/brand-logo.tsx` and `logo-data.ts`. `scripts/prepare-dayos-assets.mjs` regenerates the brand trace.

Unused legacy illustrations, Dayos sculpture concepts, Learn/Apply/Earn images, xSkill mockup, removed Winzsealters cover and superseded videos were deleted on 2026-10-08. Review screenshots in `assets/review/` document prior work and are not served by the website.
