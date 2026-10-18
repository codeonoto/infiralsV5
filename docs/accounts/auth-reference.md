# Auth screenshot refinements

The owner's latest desktop and mobile screenshots govern `/auth`. Use the cream split layout, a centred form and headings, short mobile provider labels, and the narrow mobile welcome-panel strip.

The card uses translucent cream and a glass edge over two diffuse colour fields. The fields swap prominence with opacity animation; they pause when the page is hidden or offscreen. Avoid continuously filtering the full moving backdrop.

The welcome panel retains its slide. Its logo, label and copy fade together, with a temporary translucent sheen during travel. Form copy uses opacity fades rather than SVG blur/threshold morphing. Keep signup and login vertically centred. Helper descriptions for username length and password length are hidden; validation remains enforced.

These are explicit owner refinements, independent of the superseded Hallmark audit. Website and Worker deployments remain on hold.

## Follow-up spacing and mobile refinement

Preserve-mode review: the existing cream/green brand, headings, provider actions, field order, legal copy and routes stay in place. DESIGN_VARIANCE 3, MOTION_INTENSITY 3, VISUAL_DENSITY 4: predictable forms with opacity feedback, plus the existing desktop panel slide.

Labels use an 8px input gap and field groups use 22px desktop / 20px mobile separation. Controls use 14px corners. The social divider fades at its outer ends. Forgot-password is right aligned beneath the password field; code mode has no duplicate password link. Switch-account links are bold. The black Send code button uses the navbar's Archivo Narrow family.

The desktop panel has a fixed brand line, “Play. Create. Learn. Together.” Its content no longer switches or morphs. Mobile hides the panel entirely, uses 16px outer gutters and a content-sized card, and switches forms with fades only. The gradient stays still on mobile. Google uses its official multicolour asset; Discord uses its brand colour with the existing brand-library glyph.

The outgoing form fades before desktop movement begins. The new form fades into the eased slide without the old blank hold. Local labels crossfade with overlapping opacity transitions.

## Gaming illustration and staged transitions (12 October 2026)

The desktop panel includes an original transparent isometric gaming setup; its generation prompt and original are in `assets/accounts/auth-gaming-manifest.md`. Username/email/credential labels use the Register now font. Credential labels align to the bottom of their row, close to the input. Login and code modes reserve identical credential/help geometry, avoiding vertical shifts. Reset password includes a Back to login control.

Motion owns the transition sequence: 280ms fade-out of form and welcome content, then the existing 480ms desktop panel slide, then a 340ms fade-in. The actual panel layout-completion callback starts the reveal. Mobile skips the slide and retains fades. Animation controls, responsive listeners and pending completion callbacks are cleaned up on unmount.

## Wallpaper and form-only blur follow-up

The owner requested the gaming illustration 10px left and 16px down, a black GAME MODE wallpaper, and continuously visible green-panel text during travel. Welcome content is now static throughout the slide. Only the form fades with a subtle 4px blur; the filter is removed after reveal. The existing fade-out, panel-slide, fade-in sequence remains.

## Reusable error notifications

`src/components/ui/site-toaster.tsx` mounts Sonner once in the root layout and exports `notify.error`, `notify.success` and `notify.dismiss`. Its cream surface, border, 24px corners, condensed heading and close control follow Cookie Preferences. Stable auth toast IDs prevent stacked duplicates. Close buttons and Sonner keyboard/swipe support are retained.

Auth validates on blur and native invalid submission. Field-specific messages are linked with `aria-describedby`, inputs receive `aria-invalid`, and invalid submission focuses the first invalid field and shows one summary toast. Correcting a field clears its error. Native validation and server security checks remain in force. API/network errors use the toast; field warnings appear as contextual popovers on focus or hover and do not contribute to form dimensions.

Validation: `node --test tests/auth-field-validation.test.mjs` covers username, email, consent, password length and code format.

## Stable warnings and switcher (12 October 2026)

The temporary white sheen on the welcome panel is removed so travel and resting states use identical colours. Feedback reserves a fixed 14px slot; field warnings and status messages sit outside document flow. Toasts appear at the top right below desktop navigation and at the top below the mobile header, with smaller mobile typography and padding. A green/yellow border fills over 6.5 seconds and dismisses the toast on completion. One animation clock controls both progress and dismissal, pauses while the notification group is hovered, focused or the document is hidden, and cancels on unmount. Reduced motion hides the border animation while preserving automatic dismissal.

The supplied theme-switcher pattern is adapted to controlled Password/Email code radios in `src/components/ui/auth-method-switch.tsx`: circular Lucide icons, a scoped shared spring outline and arrow/Home/End keyboard navigation. It uses the existing auth mode and Motion setup, so no theme provider or `next-themes` dependency is necessary. The project already has TypeScript, Tailwind and `src/components/ui`.

## Required policies and inline reading

Email signup requires the combined Terms of Service and Privacy Policy checkbox. Native required validation and the submit guard enforce acceptance. Google/Discord users accept both policies when completing username setup after sign-in. Marketing email remains optional. The policy controls open `LegalPolicyDialog` on the auth page using Cookie Preferences cream colours, rounded chrome and the existing Radix dialog focus trap. The header and return control stay visible while the full shared legal content scrolls. Escape, close and outside clicks return to the form without accepting policies or losing entered values. Related Terms/Privacy links switch the document inside the same dialog. Published legal wording is reused unchanged.

## OAuth username setup and navigation

`OnboardingView` reuses the auth split glass card, fixed gaming illustration, form typography, black action and mobile panel hiding. Profile errors use the themed toast and contextual field popovers. Consent remains required at native form validation, the submit guard and the existing profile API. OAuth provider buttons no longer require consent before redirecting. Auth/account navigation and reloads skip the site strip cover; public-page transitions remain intact. `tests/account-navigation.test.mjs` checks route boundaries and reload bootstrap behaviour. The shared onboarding view was visually checked in a temporary local preview, which was removed before the production build; an actual Google/Discord sign-in was not performed.
