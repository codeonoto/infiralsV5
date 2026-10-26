# Oracle Git deployment

This workflow polls one reviewed Git branch on the existing VM. It does not use
GitHub Actions, add a paid service, create an internet-facing webhook, or open SSH
to hosted runners. A push to `codex/oracle-production` is eligible for deployment
after the next one-minute poll. Builds take additional time.

The current local `main`, local `origin/main`, and live Vercel commit are
`5c6eb39`. The Oracle release includes later verified source from an isolated
1,552-file snapshot plus the migration overlays. **Do not enable this workflow
against `main` or push the active checkout wholesale.** Seed the named production
branch from the exact current Oracle candidate, review its diff, and include the
scoped `tests/profile-disk-storage.test.mjs` fixture. The Vercel-uploaded snapshot
did not contain the tests directory.

## Trust boundary

- Only the root-owned manager scripts installed in `/usr/local/lib/infirals`
  execute as root. Pulling new source never replaces these manager scripts.
- The private GitHub repository needs a dedicated read-only deploy key. Its
  encrypted private key and machine unlock remain on Oracle. Never copy the
  owner's SSH key or a GitHub personal token into the repository or build.
- `oracle-deploy-access.mjs` unlocks only the dedicated encrypted deploy key in a
  short-lived `ssh-agent`. The passphrase comes from the service's systemd
  encrypted credential, never a command argument or repository variable. The
  wrapper enforces `BatchMode=yes`, strict host checks and a root-only pinned
  `known_hosts` file. It stops that agent when the operation ends.
- A separate `infirals-build` account installs dependencies and executes source.
  It receives only `/etc/infirals/build-public.json`, whose keys must all begin
  `NEXT_PUBLIC_`. Production credentials, private media and runtime configuration
  are inaccessible to this account. Builds must not rely on the primary
  workstation's `.env.local`.
- Both runtime slots use the existing unprivileged `infirals` account and the
  root-owned `/etc/infirals/production.json`. Private uploads keep their existing
  shared location, outside every release.
- Tracked source containing symlinks, submodules, generated output, `.env` files
  other than `.env.example`, or private-key filename extensions is rejected.
  This is a path guard, not a substitute for reviewing source for credentials.

## Server installation prerequisites

The integrator installs these reviewed local files; this document does not imply
that the installation or external GitHub deploy-key grant has already happened.

| Local file | Installed path |
| --- | --- |
| `scripts/hosting/oracle-deploy.mjs` | `/usr/local/lib/infirals/oracle-deploy.mjs` |
| `scripts/hosting/oracle-deploy-lib.mjs` | `/usr/local/lib/infirals/oracle-deploy-lib.mjs` |
| `scripts/hosting/oracle-deploy-build.mjs` | `/usr/local/lib/infirals/oracle-deploy-build.mjs` |
| `scripts/hosting/oracle-deploy-slot.mjs` | `/usr/local/lib/infirals/oracle-deploy-slot.mjs` |
| `scripts/hosting/oracle-deploy-access.mjs` | `/usr/local/lib/infirals/oracle-deploy-access.mjs` |
| `scripts/hosting/oracle-deploy-askpass.mjs` | `/usr/local/lib/infirals/oracle-deploy-askpass.mjs` |
| `scripts/hosting/infirals-slot@.service` | `/etc/systemd/system/infirals-slot@.service` |
| `scripts/hosting/infirals-deploy.service` | `/etc/systemd/system/infirals-deploy.service` |
| `scripts/hosting/infirals-deploy.timer` | `/etc/systemd/system/infirals-deploy.timer` |
| `scripts/hosting/oracle-deploy.example.json` | `/etc/infirals/deploy.json` |

Create `infirals-build` as a system account with home `/srv/infirals-build/home`,
no interactive shell, and its own group. It must not join the runtime `infirals`
group. Keep both `/srv/infirals-build` and `/srv/infirals-build/releases`
`root:infirals-build`, mode `750`. Only its `home` cache directory and each new
build leaf belong to the build user. The manager refuses symlinked, non-root or
group/other-writable parents before privileged writes. Store the public build JSON as
`root:infirals-build`, mode `640`. It must include the current public Supabase URL,
publishable key and existing `NEXT_PUBLIC_*` product flags. The manager supplies
the platform/build flags itself.

Set `/etc/infirals` to `root:root`, mode `711`, so the separate build group can
traverse to its named public file without listing the directory. Keep
`production.json` `root:infirals`, mode `640`, and the `slots` directory
`root:infirals`, mode `750`. The build user must fail a direct read of the
production file and private media, while succeeding at the public JSON read.

Install manager JavaScript files `root:root`, mode `644`; the askpass helper is
executable mode `700`. Create `/etc/infirals/git` `root:root`, mode `700`, containing
the encrypted `id_ed25519` and pinned `known_hosts`, both mode `600`. Validate the
GitHub host keys against GitHub's official published fingerprints before storing
them. Grant only that public deploy key read access to this one private repository.
Create its random unlock passphrase locally on Oracle and pass it through a pipe
to `systemd-creds encrypt --with-key=host --name=git-passphrase`; store the result
at `/etc/credstore.encrypted/infirals-git-passphrase`, root-only. Never print the
passphrase, export it to the workstation, or write an unencrypted private key.
The encrypted credential is machine-bound. Recovering another host requires
rotating this dedicated repository key; it does not require the owner's key.

Make `/srv/infirals`, its `releases` directory, and the `shared` parent
`root:infirals`, mode `750`, preserving the existing ownership and permissions of
`shared/profile-media` and its files. Create `/etc/infirals/slots` as
`root:infirals`, mode `750`. Keep the bare mirror
`/srv/infirals/repository.git` root-only. Do not store authentication data in its
remote URL. Set its `origin` URL to the exact configured repository and verify
fetch access to the named production branch.

The root-owned Nginx file `/etc/nginx/conf.d/infirals-upstream.conf` initially is:

```nginx
upstream infirals_app { server 127.0.0.1:3100; keepalive 16; }
map $host $infirals_release { default "migration-20261026"; }
```

In the existing apex TLS server, replace only the loopback `proxy_pass` with
`proxy_pass http://infirals_app;` and add
`add_header X-Infirals-Release $infirals_release always;`. Preserve HTTPS,
forwarded-header handling, private media authorization, ACME and www redirect
rules. Test Nginx before reload and confirm that the release header is visible.

Initialize `/srv/infirals/deploy-state.json` as root-owned mode `640`:

```json
{
  "activeSlot": "blue",
  "slots": {
    "blue": {
      "sha": "migration-20261026",
      "release": "/srv/infirals/releases/migration-20261026",
      "port": 3100,
      "service": "infirals"
    }
  },
  "previous": null
}
```

`systemctl daemon-reload` loads the new units. Keep the timer disabled until one
real isolated build, candidate check, production switch, browser check and
rollback test have passed. Enabling the timer is the final activation step.

## What happens after a push

1. The root manager takes a filesystem lock, verifies the current live release
   header against its state, fetches the single configured ref and resolves an
   exact 40-character commit. It never runs the mutable primary checkout.
2. A commit already deployed or already failed is skipped. A later deployment
   must descend from the active Git commit. Force-resetting the production branch
   does not silently deploy old or unrelated code.
3. The source tree is checked, archived and extracted into an isolated build
   directory. GNU tar uses `--ignore-zeros` to consume the Git archive pipe through
   EOF, including trailing padding; the pipe and both child exit statuses must
   still succeed. At least 10 GiB free space is required.
4. As `infirals-build`, in its own restricted systemd unit, it runs locked `npm ci --include=dev`, lint, TypeScript, the scoped media
   safety test and a webpack production build. Only public build settings are
   available. The unit can write only its build leaf and home cache, hides runtime
   media/credentials, and kills lifecycle/background descendants before root
   copies artifacts. The exact commit is embedded as Next's `deploymentId` and
   returned by its explicit `generateBuildId` function.
   Its `PartOf` relationship stops it if the parent deploy service stops, and its
   25-minute runtime cap is shorter than the parent service's 30-minute timeout.
   `NODE_ENV` remains `production`; the explicit install flag retains the ESLint,
   TypeScript and build tooling that npm would otherwise omit in this environment.
5. The standalone server and supplied public assets are copied into a new
   root-owned release. Build symlinks cannot escape the copied release.
6. The inactive app slot starts on loopback 3100 or 3101. Candidate mode disables
   deletion/email work. Public pages, a public profile, unauthenticated API 401,
   disabled dev endpoint 404 and the absence of Vercel-only analytics are checked.
7. The candidate restarts with normal production settings and passes health
   checks again. Nginx's upstream is changed atomically and reloaded only after
   `nginx -t` passes. A trusted local HTTPS request verifies both response health
   and the expected release header.
8. The new slot is enabled at boot, the new state is saved, and the old slot drains
   for five seconds before it stops. The old release remains on disk.

A failed install, check, build or candidate start leaves the live upstream alone.
A failed switch or live health check restores the previous upstream before
stopping the candidate. Failure of the final old-slot stop is reported separately;
it does not roll back an already healthy committed deployment. A failed commit is
not rebuilt every minute. Push a corrected commit or explicitly retry it.

An aborted candidate also restores the inactive slot's original JSON and the
previous service enablement. Rollback verifies the root-owned `release.json`
against the saved slot SHA/path/service, rewrites that exact configuration and
restarts it. A failed build cannot replace the recorded rollback release. Before
the first deployment, create `release.json` in the existing legacy release with
`{"sha":"migration-20261026"}` and root-owned mode `640`.

## Static assets and open browser tabs

Next's source documentation warns about stale JS/CSS and RSC navigation across
builds. The trusted build helper embeds the commit SHA as `deploymentId` so
mismatched navigation can trigger Next's reload behavior. It also sets
`generateBuildId` to return that same SHA. Next 16 uses a constant build ID when
only `deploymentId` is set; the explicit function gives each commit separate
manifest paths under `/_next/static/<buildId>/`. Existing custom values for either
property stop the build for review rather than being silently replaced.
The manager also merges hashed static files
into `/srv/infirals/shared/next-static` and links each standalone runtime's
`.next/static` to that root-owned store. Different bytes at an existing path are
rejected instead of replacing a cached asset. Old static files are retained;
release pruning must not remove them casually while browser caches can refer to
them. This workflow does not create a shared distributed ISR cache or promise
that unsaved browser form state survives a version reload.

The source build directory and previous releases are not automatically deleted.
Monitor disk use and review retention separately. The free-space guard stops
future deployments before the filesystem becomes full.

## Status, retries and Oracle rollback

```sh
systemctl list-timers infirals-deploy.timer
sudo journalctl -u infirals-deploy.service --since '30 minutes ago' --no-pager
sudo /usr/local/bin/node /usr/local/lib/infirals/oracle-deploy.mjs --status
sudo systemctl start infirals-deploy.service
sudo flock -n /run/lock/infirals-deploy.lock /usr/local/bin/node /usr/local/lib/infirals/oracle-deploy.mjs --rollback
```

For an explicit retry, run the access wrapper in a transient root service named
`infirals-deploy-retry.service`, setting
`Environment=INFIRALS_DEPLOY_PARENT_UNIT=infirals-deploy-retry.service`, with the
same `LoadCredentialEncrypted=git-passphrase:/etc/credstore.encrypted/infirals-git-passphrase`
property and the same deployment lock, passing `--retry`. Calling it directly
without a systemd credentials directory deliberately fails to unlock the key.
A local rollback does not fetch Git and can use the direct manager command above.
A rollback starts and checks the prior slot before
routing to it. Both slots use the same private Oracle media backend, so this
Oracle-to-Oracle code rollback does not move uploaded files. Reverting all the way
to the older Vercel/Supabase-media deployment remains a separate recovery process.
The rolled-back Git commit is blocked from automatic re-deployment; push a fixed
descendant commit or deliberately use `--retry` to deploy that same commit again.

If a crash leaves the live release header inconsistent with the saved state,
the next poll stops with `LIVE_STATE_MISMATCH_REQUIRES_OPERATOR_REVIEW`. Inspect
the root-owned state, installed upstream file and both slot services. Preserve
the healthy live process, then reconcile that state or restore the known prior
upstream and verify it before restarting polling. The poller deliberately does
not guess which release the operator intended after an interrupted commit.

## Local verification

```sh
node --test tests/oracle-deployment.test.mjs
npx eslint scripts/hosting/oracle-deploy*.mjs tests/oracle-deployment.test.mjs
```

These tests cover unsafe paths, secrets in build configuration, incorrect targets,
failed-build isolation, rollback ordering and post-commit drain failure. They do
not replace the required real Linux build, service start and public browser test.
