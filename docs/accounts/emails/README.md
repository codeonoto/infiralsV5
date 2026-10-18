# Shared INFIRALS email theme

All 13 Supabase authentication and security email templates use the approved launch-updates email header and footer through `workers/email/brand-email.mjs`. Cream content, yellow INFIRALS branding, dark footer, social links and help@infirals.in stay consistent. Transactional auth emails omit the marketing unsubscribe link.

Regenerate templates and inactive previews: `node scripts/export-auth-emails.mjs`.
Preview locally: `node scripts/preview-auth-emails.mjs`, then open http://localhost:3095.

OTP is a continuous selectable text node with visual digit separators. Copying does not insert spaces into the actual token. Email clients may omit the decorative background; the code remains readable. Standard HTML email cannot reliably execute JavaScript or access the clipboard, so there is no pretend Copy button or URL containing an OTP. A native mail-client copy action may be available; otherwise select/copy the code.

Signup, sign-in, recovery and reauthentication use `{{ .Token }}`. Invitation and email-change keep `{{ .ConfirmationURL }}` because those flows need their existing confirmation links. Security notification enablement is separate from template styling and was preserved.

Password setup and signed-in changes share the recovery OTP mechanism, with separate copy selected by `.RedirectTo`. `password_action=first` selects **Set your first password**, `password_action=change` selects **Change your password**, and ordinary recovery retains **Reset your password**. The marker contains no OTP and grants no authorization. Saved password capability and OTP verification still gate every update. Both Connect Email and Manage Password use this flow.

`set-first-password.html` and its inactive preview show the new setup message; `change-password-preview.html` shows the change message. `reset-password.html` is the combined Supabase recovery template. Its shared subject is **Your INFIRALS password verification code**; the heading and preheader distinguish the requested action. Exact `/auth?password_action=first` and `/auth?password_action=change` redirect URLs must be allowed for each serving origin. The hosted template and the six exact URLs for localhost:3001, infirals.in and www.infirals.in were saved on 16 October 2026; no wildcard entries were added. The optional 127.0.0.1 origin requires its own matching allowlist entries before using that host. No real inbox test was performed.

No website or notification Worker deployment is required or performed for these template edits. Real inbox rendering still needs an owner OTP test after the saved template change; browser previews use inactive sample codes.

## Account deletion repair, 17 October 2026

The hosted Magic link/OTP template now selects **Confirm account deactivation** or **Confirm permanent deletion** from the exact `email_action=schedule` and `email_action=delete_now` redirect markers. Ordinary sign-in retains its own heading. Eight exact deletion redirects were added for localhost:3001, 127.0.0.1:3001, apex and www. Markers select copy only; server-derived intent, verified OTP, signed proof and explicit confirmation authorize the action.

Supabase rejects unrendered subjects longer than 255 characters. The shared OTP subject is therefore **Your INFIRALS verification code** and the recovery subject remains **Your INFIRALS password verification code**. Purpose-specific headings, body text and preheaders identify the requested action. Do not restore the oversized conditional subjects.

All 13 hosted template bodies were compared with the generated source after saving. Provider link/unlink copy now names `{{ .Provider }}`. Security-notification enablement remains unchanged. Some subject values are redacted by the browser, so those were supplied from the manifest and their saved state checked rather than bypassing redaction.

`workers/email/account-lifecycle.mjs` supplies separate deactivated/scheduled, cancellation and permanent-deletion confirmations. The permanent-deletion event commits only with successful Auth deletion. The private RLS outbox migration was applied to the hosted project after an encrypted backup and successful loopback restore. Sender credentials and outbox enablement are configured locally and for the next Vercel production deployment. Three official Resend simulated-delivery addresses reported delivered; this is not a real member mailbox test.

Use `node scripts/preview-auth-emails.mjs` and open `/deletion-schedule`, `/deletion-delete_now`, `/account-scheduled`, `/account-cancelled` or `/account-deleted` on port 3095 to inspect inactive previews. Website deployment and production Cron activation remain a coordinated release step; see `workers/account-deletion/README.md`.
