# Notifications and cookie preferences

Frontend: Vercel /api/notifications/[action] proxies the Cloudflare Worker at https://notifications.infirals.in. The Worker uses the infirals-notifications D1 database. No account authentication or commerce backend was added.

The user has configured RESEND_API_KEY in the Worker. It is stored as an encrypted secret, alongside TURNSTILE_SECRET. Never commit or print these values. TURNSTILE_SITE_KEY is public. No secret is needed in the frontend or Vercel project.

## Flow

1. A visitor confirms they are 18 or older and separately opts in to updates about Store, xStudio and xSkills. The form does not collect a birthdate.
2. The website proxy checks the age declaration before forwarding the request. The Worker checks it again before accessing subscriber data. The Worker also validates the email, consent, origin and single-use Turnstile token (including hostname and action).
3. D1 saves a pending request; Resend sends the themed confirmation email. Sending failure never reports a successful signup.
4. The visitor opens the confirmation page and presses Confirm. Merely opening a link does not subscribe them, which avoids email scanners confirming it.
5. Use confirmed records with the current adult consent version for future launch announcements. Earlier confirmed subscriptions retain their original consent version. A subscriber can unsubscribe and rejoin under the new form. Confirmation tokens are random, hashed in D1, expire after 24 hours, and are consumed once.
6. A signed unsubscribe link and one-click POST endpoint stop announcements and invalidate remembered sessions. Resending preserves older unsubscribe links.

The browser cookie contains an opaque random ID, not an email address. D1 keeps only its hash. The HttpOnly, Secure, SameSite=Lax cookie expires after 90 days and is only stored with functional-cookie permission. Without that permission, the current mounted site can display success in memory, but a reload forgets it. Changing or forgetting the remembered address does not unsubscribe the server record.

Cookie preferences are stored locally for 180 days. Accept enables remembering; Essential only disables it. A consent card appears on a first visit when no choice has been saved. Preferences can be reopened from the cookie icon in every footer. No analytics or advertising cookies are currently installed. Privacy details are published at /privacy.

## Free-tier safeguards

At most three confirmation requests per address per hour, at least 60 seconds apart; at most 80 provider sends reserved per UTC day across this application. These safeguards leave headroom under the provider's free daily quota but do not account for emails sent by other applications in the same provider account. No paid subscription or overage option was enabled.

Pending requests older than seven days past expiry, expired sessions and old daily budget rows are cleaned during subsequent signups. Email addresses, bearer tokens and credentials are never logged by this Worker. Query strings and automatic invocation logs are disabled/redacted in Worker observability.

## Verification

Run `node --test tests/notifications.test.mjs tests/notifications-age-proxy.test.mjs` for the Worker and website proxy tests. The Worker tests use an in-memory SQLite database and mock outbound provider and Turnstile requests. Run `npm run lint`, `npm run typecheck` and `npm run build` for the site.

Production testing must additionally check a real confirmation email, its confirmation button, reload persistence, cross-page masked status, Essential only, and unsubscribe. A real managed challenge needs a human if Cloudflare asks for interaction; never bypass it. Test delivery and inbox placement are separate from API acceptance.

## Operations

- Email design and sender updated live on 11 October 2026. From: INFIRALS <updates@infirals.in>; Reply-To and footer contact: help@infirals.in. Help forwards to the existing verified infirals@gmail.com destination through free Cloudflare Email Routing. No paid plan was activated. Footer socials are text links; the two Phosphor bullet icons are served by the notification Worker at /assets/email/v1/. Resend template infirals-launch-confirmation is published; the Worker continues sending its shared HTML/text directly. Settings/source verification confirmed both existing secrets were retained, and production icon URLs plus notification config returned HTTP 200. Real inbox delivery and forwarding receipt have not been retested during this change.

- Dashboard: Cloudflare → Workers & Pages → infirals-notifications → Settings → Variables and Secrets.
- Subscriber database: Cloudflare → D1 → infirals-notifications. Future announcements must query confirmed subscribers only and must include unsubscribe support. No automatic launch broadcast is configured.
- Before sending launch announcements to the India audience, use confirmed subscribers with the current consent version, identify INFIRALS as the sender, and test the unsubscribe link with a controlled inbox. Keep account and confirmation emails separate from campaigns. Review local requirements before targeting recipients in another country.
- Schema: workers/notifications/schema.sql. Worker source and non-secret configuration: workers/notifications/worker.mjs and wrangler.jsonc.
- When deploying through the API, preserve existing secret_text bindings. Do not overwrite user-added sending credentials.
- V5 sitemap: https://infirals.in/sitemap.xml. Google Search Console resubmission was accepted on 10 October 2026. Its old discovered-page count remains until Google reads the new sitemap.
- Homepage title: Where Play Meets Possibility | INFIRALS. Route titles use the route name, for example Realms | INFIRALS.
- Favicons and general Open Graph thumbnails use the square logo; large Twitter cards retain the brand banner. Editorial article sharing retains its cover image. Preview layout and cached previews are controlled by the receiving application.

### Production verification — 10 October 2026

- Vercel production deployment `dpl_6ncFrtdg6DFdCUKyPFe8qinQ2ahc` is Ready; release `db8c972` is live on infirals.in.
- All 18 public routes, 100 referenced assets, internal anchors, canonical metadata, sitemap and robots passed the live audit. Retired and unknown routes return 404.
- A real signup through the Store form passed production Turnstile verification and sent a themed confirmation email to the owner's supplied INFIRALS inbox. The owner confirmed delivery and completion; D1 records the subscription as confirmed. Only one provider send was reserved for this test.
- Browser verification covered pending masked status after reload and across Store/xSkills, saved cookie preferences, Essential only clearing remembered browser state, mobile preferences at 390 × 844, and Escape dismissal.
- Unsubscribe, expired confirmation, resend limits, token hashing, send failures and daily budgets passed SQL-backed automated tests. Live unsubscribe was not used on the owner's confirmed subscription.
- Both provider and Turnstile credentials are secret_text bindings. No credentials are included in this repository.
