# Registration completes at Finish setup

- Auth/email/provider verification creates the session needed to securely submit onboarding. It does not create an INFIRALS member profile.
- The auth form no longer attempts to save a profile automatically after verification.
- `/account/navigation` returns only `{ signedIn: false }` for a session without an `account_profiles` row, preserving Register now instead of displaying the member avatar. The navbar hook clears a previous display on this response.
- Register now opens `/auth`; a verified session with no profile resumes `/account/onboarding`. Recovery retains its own form.
- Username, DOB and consent are required at Finish setup. Field labels use red bold stars, and the redundant `(required)` copy is removed.
- The private DOB onboarding migration was applied to the configured database after a rollback check. Existing account/profile rows and release settings were unchanged. Anonymous RPC execution remains denied and account-profile RLS remains enabled.
- New account registration saves the username, private DOB and consents atomically; only then does navbar member state appear. Existing accounts remain valid.

Verification: `node scripts/run-profile-p2-services.mjs --onboarding-dob` passed against disposable real Auth/database services. It checks pending navigation, absent member rows, protected-route redirects (including Next.js streamed redirects), invalid/missing DOB rejection, successful registration, completed navbar display and retry/privacy behavior. Ten focused auth validation/navigation tests passed; changed-file lint and TypeScript passed.

Database evidence: `evidence/onboarding-dob-db-apply-20261017.json` and `evidence/onboarding-dob-db-check-20261017.json`.

No website deployment, commit or push. Browser control remains disabled in Work settings, so the compact lever and updated stars have not received a new rendered browser inspection.
