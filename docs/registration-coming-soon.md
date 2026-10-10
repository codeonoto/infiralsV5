# Register Now Coming Soon dialog

The shared RegisterButton now opens a warm-gray Coming Soon dialog with a newly generated welcoming teddy and the supplied INFIRALS logo embroidered in the correct feather-up orientation. Desktop places the teddy beside editorial copy; mobile stacks the full mascot above the message. The mint illustration panel was removed at the user's request and replaced with four moving Coming Soon rows behind the teddy in the Store palette, alternating left and right. Registration remains unavailable; the only external CTA is the existing verified Discord community URL.

The existing Radix dialog retains focus trapping, Escape dismissal, close control and trigger focus return. Button styling and homepage closing-card geometry are preserved. No registration backend or email collection added. Styles use a CSS Module scoped to this dialog.

Original and exact generation prompt: `assets/registration/manifest.md`. Optimized image: `public/assets/registration/welcome-teddy.webp` (667×1000, transparent alpha, 158182 bytes), created with the built-in image tool. Supplied logo and existing mascot were reference inputs.

Validated desktop 1440×1000 and mobile 390×844 in the browser. Artwork loaded, keyboard Tab reached the Discord CTA, Escape dismissed the dialog. Lint, typecheck and production build passed. Screenshots: `assets/review/register-coming-soon-desktop.jpg`, `assets/review/register-coming-soon-mobile.jpg`.

Typography motion follows the existing site preference, pauses when artwork is offscreen or the document is hidden, and is removed with the dialog. Observer and visibility listener cleanup verified in source. The icon control pauses/resumes all four rows; live computed styles verified normal/reverse/normal/reverse running directions, and all four paused after activation. Artwork background computed transparent. Latest screenshots: `assets/review/register-moving-text-desktop.jpg`, `assets/review/register-moving-text-mobile.jpg`. Website resumed on port 3001 with HTTP 200 after the user's session reset.
