# INFIRALS default page design

## Shared toast design, 15 October 2026

All website and profile toast notifications use `notify` from `src/components/ui/site-toaster.tsx`. The existing `profileToast` helper delegates to the same component. Use success, info, error or warning according to the actual result. Do not add another toast surface.

The owner selected a compact rounded surface with a severity-colored icon, supporting text, subtle grid texture and color fill that completes over the notification's lifetime. Every toast closes after four seconds, including while hovered/focused. Replacing a toast with the same ID restarts both fill and lifetime. Manual dismissal remains available. The fill slides continuously with a lighter 16% accent tint and a soft 24px feathered edge. A synchronized 3px bottom progress line makes the left-to-right progress clear. Reduced motion uses a gentle surface fade while retaining the small directional progress indicator.

Automatic notifications default to top-left on desktop and top-center on mobile. For a recent click or keyboard activation, use the opposite vertical half: an upper-half action places the toast bottom-right, and a lower-half action places it top-right. Mobile/touch layouts use bottom-center or top-center instead. Toast dismissal clicks do not change the tracked action. Keep mobile bottom notifications above the profile editor's fixed bottom navigation.

Shared desktop width is 380px; mobile uses the viewport width minus 32px. Height follows the message. Colors are captured from the current page/profile theme when the toast is shown, including dark profile colors; profile font is reused when present, otherwise Arial/Helvetica. Keep field-validation hints beside their fields. Owner amendment: profile save errors use only the main shared toast. Do not render a sub-toast or action buttons inside notifications. Character No character and Reset controls keep the compact ProfileActionButton variant matching Profile gradient Random; photo controls retain the default variant. The four-second lifetime remains unchanged; a warning icon in profile quick actions reopens the current recovery toast after dismissal. Do not duplicate save errors in the main section.

Read-only browser verification: `node tests/site-toasts.spec.mjs /u/<saved-username>` against the running local site. The checks do not submit credentials or mutate member/database data; clipboard failure is an explicit injection. Evidence: `docs/accounts/profile/evidence/shared-toasts-20261015.json`.

The owner selected the existing `/about` page as the default visual standard on 11 October 2026. Begin every new page and requested redesign with that page's actual typography, surfaces, spacing, cards and interactions. Use `src/components/company/company.module.css` as the authoritative visual reference, together with the rendered About Us page.

Import `src/components/ui/page-design.module.css` and apply its `page` class to a new page's root. It supplies the About Us typography and reusable `hero`, `heroLead`, `chapter`, `section`, `prose`, `label`, `card` and `textLink` classes. Its variables are scoped to the page. Reuse existing shared navigation and footer.

## Typography

- Body copy and controls: Arial, Helvetica, sans-serif, as used by About Us. Do not inherit Archivo Narrow for ordinary page copy or form controls.
- H1/H2: the existing `--font-display` (IBM Plex Sans Condensed), weight 400, uppercase, tracking -0.035em. Use About Us line-height 1–1.04 instead of the old 0.9 default.
- H3/H4 and editorial labels: `--font-editorial`, weight 700. The current editorial variable resolves to the same display family.
- Small technical labels: the existing `--font-mono` (IBM Plex Mono), 10–11px.
- Editorial prose: 22–30px on desktop, 21px on mobile, line-height 1.4; supporting card copy 18–20px. Forms need readable 16px inputs and 14–16px controls rather than editorial prose sizing.

## Theme and spacing

- Black hero sections, white content chapters, #f3f3f3 cards, black text and #444 secondary text.
- #1eaa62 for small status dots, focus outlines and link accents; #fff100 for selective highlights. Preserve supplied INFIRALS branding.
- Use the existing fluid `--page-gutter`: clamp(24px, 4.4vw, 112px), with the current mobile 24px gutter.
- Editorial section separation: 190px desktop / 130px mobile. Heading-to-prose spacing: 68px / 44px. Paragraph separation: 36px. Card/grid gaps: 24–30px.
- Chapter top corners: 64px desktop / 32px mobile. Cards: 28–36px. Small labels: 6px.
- Adapt spacing to the page's purpose: a login form uses a compact form rhythm within this visual language. Do not copy the About hero's full-screen height or 190px story gaps between form fields.
- Use the About Us restrained link/arrow treatments and existing functional shared buttons. Do not invent unrelated themes, typefaces, decorative effects or generic card-heavy layouts.

## Applying the default

This is the primary default for future pages, including account screens. Root DESIGN.md's original Dayos document remains a historical/homepage reference; its substitute fonts and generic layout measurements do not override this default. Explicit page-specific user instructions remain highest priority. Preserve the approved homepage/navbar and Realms treatments unless the owner requests changes to them.

The shared module establishes the starting point for new work; existing routes retain their styles until requested. Review the rendered page at desktop and mobile sizes, keyboard access and reduced motion before declaring a visual change complete. Website and Worker deployments remain on hold.

## Explicit account-page treatment

The latest owner refinements supersede the earlier dark-glass and light-card trials. `/auth` and `/account` retain About Us typography and follow the current cream split layout and responsive/motion rules in [accounts/auth-reference.md](accounts/auth-reference.md). Third-party brand marks use Font Awesome Brands through `src/components/brand-icons.tsx` by default; functional UI controls continue using Phosphor.
