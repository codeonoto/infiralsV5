# Anonymous article feedback

Blog, Guides and News articles end with “Was this article helpful?” and Yes/No thumbs. No account is required. The selected answer is acknowledged only after a successful database write. Choosing the selected answer removes it. Counts and identities are never returned by this API.

## Local preview

Run `node scripts/run-content-feedback-local.mjs` from this checkout, then `npm run dev -- --webpack` if the existing port 3001 server is not already running.

The helper starts PostgreSQL bound to 127.0.0.1, applies only the feedback migration to this local database, and configures only CONTENT_FEEDBACK_* keys in ignored .env.local. Durable local files and generated credentials live under ignored output/qa/content-feedback/. Keep the helper running while using the preview; rerunning it reconnects to an existing instance or restarts the same data directory. It never reads hosted database credentials. Use http://127.0.0.1:3001 for this configured origin.

## Server configuration

- CONTENT_FEEDBACK_ENABLED: true to enable storage.
- CONTENT_FEEDBACK_DATABASE_URL: a restricted login with membership in content_feedback_writer. Do not use a superuser or service-role connection.
- CONTENT_FEEDBACK_DATABASE_CA_PEM: optional trusted CA for a remote database. Remote connections verify TLS certificates.
- CONTENT_FEEDBACK_ORIGIN: exact canonical origin, including scheme and port when applicable.
- CONTENT_FEEDBACK_SECRET: private random secret of at least 32 characters. Keep it stable across instances and restarts. Rotation invalidates existing guest identities.

Hosted migrations 20261020092212_article_feedback.sql and 20261020093729_article_feedback_direct_access_policy.sql were applied on 20 October under the owner’s explicit release authorization. The content_feedback_app login inherits only the restricted writer function privileges. Public roles and direct table reads are denied. Production configuration is stored in Vercel; no credentials are committed. TLS and save/change/remove/privilege checks passed. See RELEASE-20261020.md for deployment and live smoke results.

## Identity and data contract

A signed HttpOnly, SameSite=Lax cookie identifies a browser for one year. HTTPS uses a Secure __Host- cookie. The database stores an HMAC of that identity, article ID, answer and timestamps. It stores no email, account ID, IP address, user agent or fingerprint.

The primary key is (article_id, voter_hash). SQL upserts and a transaction advisory lock make repeat/concurrent requests idempotent. Yes/No changes replace one row; removal deletes it. Feedback is attached to the stable article ID across revisions. Existing Blog articles use BLOG- plus their canonical slug; preserve or migrate this key when renaming a slug.

One browser identity can submit one active answer per article. Clearing cookies, using another browser/device, expiration or secret rotation creates a new identity. Anonymous voting cannot guarantee one vote per human. Logged-in visitors also use this browser identity; there is no account-based merge.

PUT requires a signed cookie, an article-bound CSRF token and the exact configured Origin. Invalid or unreleased articles return 404 before storage access. Local drafts are allowed only in development on loopback port 3001, matching the existing preview policy. All responses are private/no-store. GET returns only the current answer and CSRF token; PUT returns only the answer.

A browser can make 30 actual answer changes per minute across articles. Identical retries do not consume this budget. This limits ordinary repeat requests; new guest identities can bypass that budget. The private rate-limit table retains one row per browser identity, including after vote removal. No scheduled cleanup or aggregate admin dashboard is included.

The private schema has RLS enabled and public roles have no table/function access. The application role can execute only read_vote and save_vote; it cannot query tables directly.

## Verification

```text
node --test tests/content-feedback.test.mjs
node scripts/run-content-feedback-local.mjs
# Keep that helper running in another terminal:
node --test tests/content-feedback-database.test.mjs
node --test tests/content-c2.test.mjs
```

Database tests use only the helper's generated loopback credentials, create uniquely named TEST-* records and remove only their own records. They check 32 simultaneous identical writes, persistence across connections, answer replacement/removal, role permissions and rate limiting. HTTP tests cover identity tampering, cross-origin/CSRF rejection, bounded input, safe failure and private response shapes.
