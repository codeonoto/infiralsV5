# INFIRALS monetization setup

## Production verification — 4 November 2026

- Website release `a7591f915e45f92fd4c90032c3433d06a6d5cced` deployed successfully
  on Oracle's blue slot. Retained rollback: `978a21dfc3f96eb2ceaa012c32d5415526b4e66d`.
- Public homepage ownership meta tag and `/ads.txt` returned the real publisher
  ID; `/ads.txt` returned HTTP 200. A published article showed the Preferred
  Sources link with `q=infirals.in` and no AdSense serving script.
- Submitted the AdSense review request in the existing owner account. Google's
  UI changed to **Getting ready / Review requested**. This is not approval.
- Server lint and TypeScript passed, storage tests passed, and all 87 static
  pages generated. The first attempt failed on a Google Fonts extensionless-URL
  loader bug; the same Cormorant Garamond family is now served from a licensed
  local Latin WOFF2 file. The subsequent production build passed.
- Removed the installed deployment manager's Minecraft stop/resume code and its
  `ExecStopPost` resume hook. Build resources: 3 GiB hard memory cap, 2900 MiB
  throttling threshold, 2048 MiB Node heap, one build CPU/worker and low scheduling
  weights. Require 4 GiB available memory before starting a build. Backups of
  the old manager are under `/srv/infirals-change-backups/minecraft-safe-deploy-*`.
- Minecraft supervisor PID `3658341` and Java PID `3658348` stayed unchanged
  through both attempts; service active, zero automatic restarts, Java TCP
  `25565` and Bedrock UDP `19132` listening afterward. No in-game verification
  was performed.
- Advertising remains disabled. Approval, a real unit ID, certified advertising
  consent and updated privacy disclosures are still required before serving.
  For Oracle, also explicitly pass these public advertising configuration values
  into the isolated build environment: its current public-build allowlist only
  forwards `NEXT_PUBLIC_*` names. Runtime-only flags do not enable prerendered ads.

AdSense integration is dormant by default. No account approval, revenue, or live
deployment is implied by the configuration alone; the verified deployment above
records the completed rollout.

The existing owner account's public publisher ID is configured as the default:
`ca-pub-7722122582852042`. The dashboard showed `infirals.in` as **Requires review**
and ads.txt **Not found** during the initial check on 4 November 2026. At that
point no review request had been submitted. The dashboard also displayed a
green ownership check; this is not site approval.

1. Add `infirals.in` to the owner's Google AdSense account. Complete the account's
   requested identity, payment and site-review steps directly with Google.
2. Set `ADSENSE_PUBLISHER_ID` to the real `ca-pub-` identifier (16 digits).
   Rebuild/deploy: the root ownership meta tag and `/ads.txt` then identify that
   account without loading advertising scripts. Without a valid ID, `/ads.txt`
   returns 404 instead of publishing a made-up seller.
3. Wait for site approval. Create a responsive display ad unit and set its
   10-digit ID as `ADSENSE_ARTICLE_SLOT`.
4. Before serving, publish/test a Google-certified advertising CMP, including
   consent withdrawal. Google AdSense Privacy & messaging is an option. Update
   `src/content/legal.ts`, `cookie-notice.tsx` and `browser-preferences.tsx` to
   describe actual advertising providers and choices; these currently state
   that advertising cookies are absent. The existing functional preference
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
