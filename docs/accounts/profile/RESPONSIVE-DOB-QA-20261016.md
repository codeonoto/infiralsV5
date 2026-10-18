# Profile responsive and onboarding DOB verification

Scope: local implementation and disposable test services only. No commit, push, deployment or hosted database migration.

## Changes

- Mobile public-profile editor uses the content pane as its scroll area. Identity fields, character gallery and music no longer collapse into small nested scroll regions.
- Narrow Connections uses one provider per row with larger actions and readable labels.
- Appearance stacks gradient/theme controls. Favorite slots no longer use desktop size containment on mobile, which previously collapsed the card.
- Narrow game cards reserve more space for titles; sessions use adaptive columns and larger touch controls.
- Username onboarding now requires a private DOB with native date entry, browser/server calendar validation and inline errors.
- A new four-argument onboarding RPC saves username, consent and DOB atomically. Existing accounts and retries retain their date. The owner API seeds the editor DOB from private onboarding data before the first profile save.
- SoundCloud now shows an actionable fallback after 20 seconds without widget readiness; delayed readiness clears the message. Cleanup clears the timer.

## Evidence

- Browser captures and measurements: `output/qa/profile-responsive-20261016/`.
- Owner profile measured at 320×568, 360×740, 390×844, 640×360, 768×1024, 900×650, 1440×900 and 1920×1080. Document width did not exceed viewport width.
- Browser inspected Overview, profile/character/connections/appearance/music panels, My Games, add/edit game dialogs, Account, sign-in methods, Sessions, Notifications, Socials and visitor profile. Add/edit dialogs, cancellation and native DOB valid/future entry were exercised. Visitor Share copied the profile link.
- Native onboarding date accepted 2000-02-29; 2999-01-01 produced the future-date error. Temporary development-only preview was removed after inspection.
- 25 focused validation/save-scope/mobile/window-fit checks passed.
- 26 additional identity, game resilience, notification and music-save checks passed.
- Three SoundCloud widget cleanup checks passed.
- Disposable PostgreSQL test passed: invalid dates reject, valid date persists, retries preserve it, cross-member and anonymous access is denied.
- `node scripts/run-profile-p2-services.mjs --onboarding-dob` passed with real disposable Auth, HTTP Route Handler and owner API. It verified invalid/missing DOB rejection, save, owner seed, retry preservation and absence from visitor HTML. The first run exposed a missing existing manual-counts migration in the test harness; the corrected isolated rerun passed.
- Service evidence: `docs/accounts/profile/evidence/account-onboarding-birthdate-environment-20261016.json`.
- Webpack production build passed. Default Turbopack build failed in a local CSS worker before compilation; project compiler configuration was not changed.
- ESLint: no errors, one pre-existing unused-variable warning in `scripts/import-profile-game-catalog.mjs`.

## Limits

- DOB migration `20261016190000_account_onboarding_birthdate.sql` is prepared and verified only in disposable databases. It must be applied to the intended connected database before new onboarding can save there. No hosted apply was performed.
- Browser control became disabled in Work settings during final checks. The final SoundCloud timeout change is code/type/build verified, not browser verified. Provider playback itself is not proven; the visitor widget remained loading during the browser session.
- Live account mutations, unlinking providers, account deletion, password changes and sign-out were not performed. Actual profile Save/Cancel interaction on the user's account was not completed; save-scope behavior has automated test evidence.
- Browser extension-injected `bis_skin_checked` attributes produced hydration warnings during preview inspection. No suppression was added to product code.
- Viewport overrides could not be reset after browser control was disabled. The browser may still display an emulated viewport until reset or tab closure.
