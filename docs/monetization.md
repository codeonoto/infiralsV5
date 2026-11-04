# INFIRALS monetization setup

Deployment policy updated at the owner's request on 4 November 2026: Minecraft
may stop temporarily during website builds and resumes on completion or failure.
The additional 3 GiB build cap, one-CPU restriction, 2048 MiB Node heap, one-worker
setting and minimum-free-RAM gate were removed. The original 5 GiB build safety
limit remains. No swap, fstab or sysctl changes were applied. A root-owned resume
marker plus systemd `ExecStopPost` covers interrupted deployment recovery.

Consent setup prepared on 4 November 2026: the existing Google European
regulations message for `infirals.in` was republished with **Consent**, **Do not
consent** and **Manage options**. Its publisher name is INFIRALS and privacy URL
is `https://infirals.in/privacy`. All supported European regions have the direct
reject button. Advertising consent mode and RTB partner-consent checks are on;
analytics consent mode remains off. Auto ads was independently verified OFF.

The standard AdSense tag loads Google's published CMP on public route entries.
Manual ad units remain separately gated OFF while the site is under review.
The privacy page and Cookie settings expose Google's revocation flow where its
European message applies, using the official callback queue and TCF applicability
signal. A blocked/unavailable CMP shows a readable status instead of a fake
working control. Notification preferences never grant advertising consent.

The Oracle public-build allowlist now permits exactly the four public
`ADSENSE_*` identifiers/switches in `.env.example` alongside `NEXT_PUBLIC_*`.
Set those public values in `/etc/infirals/build-public.json` for prerendered pages
and in the runtime configuration when activating later; runtime-only changes
do not enable static article placements. Runtime credentials remain excluded.
Before activating, update the current "advertising disabled" disclosures too.

Live preview after deployment: `/privacy?fc=alwaysshow&fctype=gdpr`. This is
Google's official message preview, not a location test or proof of site approval.

Manual ad serving is dormant by default. The standard tag loads for consent
management; no account approval or revenue is implied by this code.

The existing owner account's public publisher ID is configured as the default:
`ca-pub-7722122582852042`. The dashboard showed `infirals.in` as **Requires review**
and ads.txt **Not found** during the initial check on 4 November 2026. After the
verification deployment, review was requested and the status became **Getting
ready**. The dashboard also displayed a
green ownership check; this is not site approval.

1. Add `infirals.in` to the owner's Google AdSense account. Complete the account's
   requested identity, payment and site-review steps directly with Google.
2. Set `ADSENSE_PUBLISHER_ID` to the real `ca-pub-` identifier (16 digits).
   Rebuild/deploy: the root ownership meta tag and `/ads.txt` then identify that
   account without enabling ad placements. Without a valid ID, `/ads.txt`
   returns 404 instead of publishing a made-up seller.
3. Wait for site approval. Create a responsive display ad unit and set its
   10-digit ID as `ADSENSE_ARTICLE_SLOT`.
4. Before serving, publish/test a Google-certified advertising CMP, including
   consent withdrawal. Google AdSense Privacy & messaging is an option. Update
   `src/content/legal.ts`, `cookie-notice.tsx` and `browser-preferences.tsx` to
   describe actual advertising providers, serving status and choices. The functional preference
   must never be treated as advertising consent. `ADSENSE_CONSENT_READY` is an
   operator readiness gate; it does not install a CMP or collect consent.
5. Only after these steps, set both `ADSENSE_CONSENT_READY=true` and
   `ADSENSE_SERVING_ENABLED=true`, rebuild/deploy, and verify consent accepted,
   rejected and withdrawn, mobile sizing, client navigation, ad blockers and
   unfilled inventory. Leave Auto ads off in AdSense initially; its account-level
   settings can insert placements beyond the manual slot.

One responsive ad is wired after article actions on shared News, Guides and Blog
templates. Authenticated editor previews do not request ads. No ads were added to
the homepage, account screens or esports tables. More placements should follow
actual traffic, viewability and reading-performance evidence. Existing articles
that replace the shared actions slot may need a separate placement later.

Preferred Sources uses Google's documented deeplink with the canonical
`infirals.in` domain. Readers must select/confirm the publication themselves;
the link neither enrolls readers automatically nor guarantees Search visibility.

Suggested revenue mix: start with AdSense as baseline display income, then add
relevant affiliate recommendations and direct gaming sponsorships once audience
data supports them. Affiliate accounts, commercial terms and sponsored content
disclosures still need setup. Do not publish invented rates or traffic metrics.

Sources: [Preferred Sources](https://developers.google.com/search/docs/appearance/preferred-sources),
[AdSense code](https://support.google.com/adsense/answer/9274019),
[ads.txt](https://support.google.com/adsense/answer/12171612),
[consent requirements](https://support.google.com/adsense/answer/13554116).
