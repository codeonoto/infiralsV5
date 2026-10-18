# Account deletion and email repair: completion record

Updated 17 October 2026. Owner priority: account deletion and accurate emails before Instagram. No Git commit/push, public website deployment, notification Worker deployment or production Cron activation was performed.

## Completed

- Server-derived schedule/delete_now intent selects distinct OTP headings, paragraphs and preheaders. Signed verification proof binds the exact action; deactivation proof cannot authorize immediate permanent deletion. Ordinary sign-in retains its own copy.
- All 13 hosted Supabase email bodies were compared with generated source after saving. Magic Link/OTP and provider link/unlink templates were corrected. Recovery continues to distinguish first-password setup, change and reset. Existing security-notification enablement was preserved.
- Supabase enforces a 255-character unrendered subject limit. Oversized conditional subjects were rejected and replaced with accurate shared subjects: Your INFIRALS verification code; Your INFIRALS password verification code. Action-specific headings and preheaders remain conditional. Some browser subject values are redacted; approved values were supplied without bypassing redaction.
- Eight exact deletion redirects saved for localhost:3001, 127.0.0.1:3001, apex and www. Site URL stays https://infirals.in. No wildcard was added.
- Separate lifecycle emails cover deactivation with the exact 24-hour deadline, cancellation and successful permanent deletion. Permanent confirmation contains no OTP or welcome-back/sign-in instructions. Connected provider accounts are unaffected.
- Private outbox migration 20261017051928 applied to hosted Supabase and registered in its migration ledger. Encrypted pre-apply backup was restored successfully only to fresh loopback PostgreSQL. Hosted pre/post counts: 5 Auth users, 0 pending deletions, 0 new mail events. No existing account was changed. RLS enabled; no direct anon/member/service-role table reads; only service-role claim/ack functions execute.
- Durable delivery uses event idempotency, bounded retries and leases. Recipient clears after provider acceptance or the 24-hour retry window. Stale deactivation/restoration messages are suppressed. Email failure cannot undo or falsely fail an already completed account deletion.
- Existing verified Resend domain supports sending. Server-only sender and ACCOUNT_EMAIL_OUTBOX_ENABLED=true configured locally and for the next Vercel production deploy. Existing alert behavior and keys were not rotated.
- All three lifecycle messages reached Resend's official simulated-delivery addresses with delivered status. No real member mail was sent. This is provider simulation, not a real user inbox proof.
- Dedicated Cloudflare scheduler code is pinned to SBlock, fixed canonical protected destination, no public execution route, no secret in source. Wrangler dry-run passed. Config remains dormant until website rollout. CLI currently has no Cloudflare login; the connected Cloudflare MCP is available for release configuration.

## Verification

20 focused Node tests pass; TypeScript passes; lint has zero errors and the existing catalog-import unused-source warning. Disposable real Auth/PostgreSQL/Storage tests pass for 24-hour scheduling, deactivation, cancellation restore, no early deletion, actual due/permanent-now deletion, peer isolation, outbox events/acknowledgement and stale-message suppression. Production webpack build passed; consult the latest final turn for current build result. Browser email layouts inspected with inactive sample codes.

Evidence: docs/accounts/profile/evidence/account-email-hosted-templates-20261017.json; account-email-hosted-migration-20261017.json; account-email-preapply-backup-recovery-20261017.json; account-email-sender-20261017.json. Screenshots and original live template backups are in ignored output/qa/account-emails-20261017/.

## Website rollout dependencies

Instagram remains next. Production release must deploy the updated website and activate the dedicated once-per-minute deletion scheduler together. Recheck pending jobs before activation and preserve disabled generic media maintenance. Do not call the authenticated destructive endpoint merely to test connectivity or delete the owner's account for verification. Detailed steps: workers/account-deletion/README.md. A real inbox OTP check remains separate from local/provider-simulation evidence.
