# Local login and profile navigation

**Superseded runtime update:** [Real local final-test connection](REAL-LOCAL-FINAL-TEST-20261015.md) records the owner's subsequent explicit hosted-enable approval. Port 3001 now uses real Supabase/CAPTCHA/profile configuration; the disposable stack is stopped. The temporary-backend notes below are historical. Website deployment and cleanup remain held.

15 October 2026. Owner requested registration/login to open the existing owner dashboard and replace the shared navbar Register now control with the existing avatar, XP ring and rocket. The profile menu contains My Profile and Sign out. Live launch remains held.

`/account` now resolves authenticated users to `/account/profile/edit`, sending incomplete accounts through onboarding first. This keeps password/OTP, OAuth callbacks and onboarding on their existing safe return-path handling. Direct editor access also requires login and onboarding. Existing public visitor returns remain supported. The owner dashboard's former Back to account links now lead home.

The shared navbar reads only authenticated display name/avatar fields through private, uncached `/account/navigation`. It refreshes on Auth changes, navigation and window focus; obsolete requests cannot restore a signed-out account. No email, DOB, UUID, owner key, private preferences or credentials are returned by this endpoint. Avatar/XP/rocket and the two-option menu are shared with the profile's own quick actions. Website progression still displays Soon; no fabricated XP was added. Profile portals inherit their light/dark surface variables, and logout from the persistent editor protects unsaved edits.

## Verified scope

- Seven actual local browser/Auth/database checks: existing entry redirect, new-member onboarding, private navbar payload, desktop/390px/320px menu/My Profile/Escape/focus and real local sign-out.
- Separate actual signup-form check opens the new user's persistent dashboard. The preview uses local autoconfirm and a test CAPTCHA; it does not certify real email or external OAuth.
- Production compilation in the isolated service harness passed. Typecheck/lint passed, with one existing catalog-import warning. Five focused account/auth-state tests passed.
- Results and desktop/mobile captures: `output/qa/account-profile-navigation-20261015/`. The optional preview access file contains only synthetic local credentials and stays ignored.

## Running preview and remaining boundary

**Latest local-port amendment:** owner requested using 3001 for all further local work and stopping 3003. `npm run dev:profile` now runs the separate local Auth/profile stack and a Next development server with hot reload at `http://localhost:3001`. The earlier 3003 preview and original 3001 server were stopped before replacement. Hosted credentials in `.env.local` and the hosted release/maintenance holds were not changed. This local stack uses separate temporary accounts; register a local test account again. Restarting this disposable harness creates a fresh local database. The production-style test mode remains separate and does not replace this running development server.

The following paragraphs record the original 3003 arrangement and are superseded by the amendment above:

`node scripts/run-profile-p2-services.mjs --account-navigation-preview` runs a separate disposable stack at `http://127.0.0.1:3003/auth` and keeps it running after successful verification. Users can register a synthetic local email/password; this is separate from the existing website on 3001 and hosted accounts. Stop the owning preview process when the local review ends. The normal `--account-navigation` mode cleans its test users/services up after the checks.

The existing real-login website on 3001 does not yet have an enabled profile connection: its application profile Auth/origin flags are absent and its hosted database release gate remains OFF. This task did not reopen the hosted gate, change the real login provider, deploy the website/Worker, activate cleanup or publish accounts. Do not report the separate local preview as working hosted-account access on 3001. P7 production blockers remain unchanged.
