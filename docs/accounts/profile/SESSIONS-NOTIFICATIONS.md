# Profile sessions and notification history

Owner-requested changes on 15 October 2026. Localhost remains on port 3001; no deployment, commit or push.

## Sessions

The Account section lists the current member's unexpired Auth sessions, three cards per page. Previous/next arrows appear above three sessions. Device icons and labels use the reported user agent. Actual hardware hostnames and geographic locations are not available from a browser and are never invented. Legacy sessions without useful user-agent data show Unknown device.

The header has refresh and sign-out-other-sessions icon buttons. Each card can revoke its selected session. The fixed private SQL checks the current session and authenticated member before deleting only that member's Auth session rows. Auth's refresh-token cascade invalidates future refreshes. Existing access JWTs can remain cryptographically valid until expiry; private profile/session APIs independently check the live session row. The account navbar and profile editor reject expired/revoked sessions on reload. Already rendered page content cannot be remotely erased.

No extra paid Auth feature or geolocation service is used. Session user-agent hints are private and cascade with their Auth session.

## Discord

A newly linked Discord login identity starts with public display ON. An existing explicit OFF remains OFF. The identity remains the same sign-in method; it is not linked a second time. Discord appears in Overview's lower Connections card for owners and visitors, subject to that visibility switch. It is excluded from the follower/subscriber Social hub.

## Notifications

Preference toggles save immediately through revision-checked, owner-bound mutations. Birthday wishes default ON; the current owner's earlier OFF was explicitly switched ON as requested and persisted after reload. Delivery of birthday messages and mentions remains planned, and the UI says so. Existing confirmed account actions and incoming friend requests produce actual System/Requests history records. No fabricated mentions or external-provider events are generated.

The profile has preference and history panels; the history categories share View all, Requests, Mentions and System labels with the navbar bell. History is owner-only, paged, limited to 28 days and retained when future notifications are muted. Confirmed account operation receipts are backfilled within that period. Incoming request events are captured from the new trigger onward. Request titles include the sender's public username; private identity, token, IP and birth-date fields are not copied into history.

Expiry is enforced at read time, on subsequent notification writes and through bounded maintenance batches in the existing minute worker/protected scheduler endpoint. Production still requires a persistent Node worker or authenticated minute scheduler, as documented for account deletion. No new paid service, plan or scheduler has been enabled. History consumes the existing database allowance; free-plan quotas still apply.

## Verification

- TypeScript, ESLint (one existing unrelated catalog-script warning), and separate-directory webpack production build.
- Seven focused session/deletion route tests: owner binding, same-origin checks, payload validation, safe device labels, no raw user-agent/token response, and selected/current session behavior.
- Disposable PostgreSQL: owner/peer isolation, individual/other/current session revocation, private permissions, Discord defaults and opt-out preservation, birthday default, recipient-only friend-request history, category queries, cutoff/prune and muted-history retention; deletion regressions retained.
- Real disposable Auth/Postgres/Storage: three actual Auth sessions, individual/other session revocation causing actual refresh failure, current and peer refresh surviving; account deletion/cancel/media regressions.
- Browser: actual owner sessions, desktop/mobile cards at 390px with no horizontal overflow, centered deletion button, birthday autosave/reload, history filter and owner/visitor Discord placement. No hosted sessions revoked or real account deletion attempted.

Applied migration and schema fingerprint: `evidence/sessions-notifications-db-apply-20261015.json`. Native session proof: `evidence/sessions-notifications-real-services-20261015.json`.

Screenshots: `output/account-sessions-desktop.jpg`, `output/account-sessions-mobile.jpg`, `output/notifications-history-desktop.jpg`, `output/notifications-history-mobile.jpg`, `output/overview-discord-connections.jpg`, `output/visitor-discord-connections.jpg`.

References: [Supabase sessions](https://supabase.com/docs/guides/auth/sessions), [Supabase pricing](https://supabase.com/pricing).
