# Account deletion scheduler

This dedicated Worker calls the existing protected account-deletion endpoint on `https://infirals.in`. It has no public execution route and is separate from profile-media maintenance. The endpoint processes only due, user-confirmed deletion requests and retries queued lifecycle emails. Local persistent Node servers use the existing one-minute timer instead.

The owner authorised activation on 18 October 2026 after clarifying that this scheduler processes confirmed deletion requests, never inactivity. The private endpoint secret is configured, the scheduled binding is true, and Cron checks once per minute. A confirmed request deactivates the profile immediately and becomes eligible for permanent deletion after 24 hours. Explicit verified Delete now requests run immediately. Cancellation remains available before the deadline.

At website rollout:

1. Verify the Vercel production project is `infirals-v5`, the origin is the canonical apex, the outbox migration is installed, and `ACCOUNT_EMAIL_OUTBOX_ENABLED=true` plus the server-only sender key are configured. Keep `ACCOUNT_DELETION_WORKER_ENABLED=false` on request-only hosting.
2. Inspect the pending deletion queue read-only before activation. Do not invoke the authenticated deletion endpoint as a connectivity test: that endpoint performs due deletions.
3. Deploy this Worker to the SBlock account pinned in `wrangler.jsonc`, keep workers.dev/preview URLs disabled, and configure `ACCOUNT_DELETION_WORKER_SECRET` through the secret binding using the exact existing application secret. Never put it into source, command arguments, logs, or a public environment variable.
4. Set the scheduled binding to `true` and add the Cron `* * * * *` only after the deployed endpoint is available. Re-deploy the config and verify the saved binding, Cron and scheduled invocation results. Cron propagation may take several minutes.
5. Verify a disposable test account flow before treating the production release as complete; never delete the owner's account as a test. Report provider simulation separately from a real mailbox receipt.

Local packaging check (no deployment): `npx wrangler deploy --config workers/account-deletion/wrangler.jsonc --dry-run`.

Failures preserve the database queue. Requests use POST, a fixed destination, bearer authorization, redirect rejection, a bounded timeout and a small validated response. Logs contain only aggregate completion/retry counts.
