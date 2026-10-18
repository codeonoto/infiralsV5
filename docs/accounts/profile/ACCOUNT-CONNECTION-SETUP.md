# Public profile account connections

Discord amendment: use [Discord sign-in connection](DISCORD-SIGNIN-CONNECTION.md) as the current authority. Discord no longer uses the standalone profile OAuth adapter; its popup guides members to Account Sign-in methods and reuses that Auth identity with opt-in public visibility. Earlier Discord standalone client/callback setup below is superseded.

15 October 2026. Local site: `http://localhost:3001`. Uses the existing hosted Auth and profile database. No Git commit, push or website deployment is included.

The connection dialog now uses account authorization in a new tab, followed by a provider-derived identity preview and **Save connection**. Social/gaming manual fields and mode switches are removed. Website keeps its name/address form. Connection authorization does not add a Supabase sign-in method or merge accounts.

## Current capability

| Provider | Implementation | Configuration/status |
| --- | --- | --- |
| YouTube | OAuth + channels.list(mine=true) | Client ID/secret and YouTube Data API v3 required |
| Discord | OAuth identify + users/@me | Client ID/secret required |
| GitHub | OAuth with PKCE + /user | Client ID/secret required; no repository scope |
| Twitch | OAuth + helix/users | Client ID/secret required; no email scope |
| Kick | OAuth with PKCE + public/v1/users | Client ID/secret and eligible developer app required |
| X | OAuth with PKCE + users/me | Client ID/secret and applicable API entitlement/credits required |
| Steam | OpenID identity verification | No API key for Steam ID; real sign-in page opened in browser verification |
| Instagram | Setup status only | Professional account and reviewed Meta integration needed; adapter not implemented |
| LinkedIn | Setup status only | Provider integration/profile-URL contract still needs implementation |
| Riot, Epic, Xbox, PlayStation | Setup status only | Eligible provider integration still needs implementation and approval where applicable |

Do not represent the unavailable platforms as connected or universally supported. No background synchronization or library import is implemented. Verified YouTube connections now display public subscriber statistics fetched server-side with the existing YouTube API key. Owner and visitor responses use the same allowlisted metrics, with a 15-minute on-demand cache, deduplicated requests and a short timeout. Hidden/missing/failed counts are never replaced with zero. Statistics are derived display data and cannot trigger a profile save or be submitted as ownership proof. No access or refresh tokens are stored. Tokens are used server-side for the identity check only.

Local verification update: the owner completed YouTube linking. The saved INFIRALS channel returned 70 subscribers during verification. Its owner connection row and visitor social card both displayed 70. Disconnect/Edit/Remove use separate labelled icon buttons with non-overlapping bounds; desktop and actual 390px mobile checks passed. See `evidence/youtube-subscriber-buttons-20261015.json`.

## YouTube, first setup

1. Open [Google Cloud Console](https://console.cloud.google.com/), select the existing INFIRALS project, and enable **YouTube Data API v3** under APIs & Services → Library.
2. In **Google Auth Platform → Branding**, set the app name to INFIRALS, support email and contact email. Keep existing sign-in app configuration intact.
3. In **Audience**, use External / Testing for local verification and add the Google account that owns the YouTube channel as a test user. Do not switch an existing published app back to Testing; use its existing suitable configuration or a separate test project.
4. In **Data Access**, add `https://www.googleapis.com/auth/youtube.readonly`.
5. In **Clients**, create a Web application client called `INFIRALS Profile Connections Local`.
6. Add this exact Authorized redirect URI: `http://localhost:3001/api/member-profile/connections/youtube/callback`. JavaScript origins are not needed for this server-side flow. A Supabase auth callback is separate from this profile callback.
7. Store the client ID and secret in the ignored local `.env.local` as `PROFILE_CONNECT_YOUTUBE_CLIENT_ID` and `PROFILE_CONNECT_YOUTUBE_CLIENT_SECRET`. Never paste secrets into chat or commit them. Downloaded credential JSON must stay outside public/source folders.
8. Refresh/restart the local development environment if its environment changes are not picked up. Open Public profile → Connections → Socials → YouTube → Connect YouTube.
9. Choose the Google/YouTube channel, authorize the read-only scope, return to INFIRALS, review the authorized channel and click Save connection.
10. Reload and inspect the saved connection and visitor page. Use a Google account with a YouTube channel. A Google account without a channel cannot provide a YouTube channel identity.

Google may require verification before general public use of sensitive scopes. Local testing does not establish launch readiness. Google Data API uses a default daily quota; channel-list calls currently cost one quota unit. Do not activate paid products or buy quota/credits as part of this setup.

## Next app registrations

Each provider has its own app/client credentials. Use the matching server-only environment keys in `.env.example`. Register the exact local callback below in each provider dashboard.

| Provider | Developer dashboard | Callback |
| --- | --- | --- |
| Discord | https://discord.com/developers/applications | `http://localhost:3001/api/member-profile/connections/discord/callback` |
| GitHub | https://github.com/settings/developers → OAuth Apps | `http://localhost:3001/api/member-profile/connections/github/callback` |
| Twitch | https://dev.twitch.tv/console/apps | `http://localhost:3001/api/member-profile/connections/twitch/callback` |
| Kick | https://dev.kick.com/ | `http://localhost:3001/api/member-profile/connections/kick/callback` |
| X | https://console.x.com/ | `http://localhost:3001/api/member-profile/connections/x/callback` |

Discord: create application, add callback under OAuth2, use only identify for this flow. No bot or privileged intents are needed. GitHub: create an OAuth App with the local homepage and callback; no private-repository permission is requested. Twitch: register a confidential app, add callback, and generate client secret; Twitch requires verified email and 2FA. Follow the respective dashboard's current requirements. Provider dashboard terms, account security changes and provider consent remain owner actions.

Before deployment, register the actual HTTPS website callback separately for every provider and configure the matching hosting secrets and `MEMBER_PROFILE_ORIGIN`. Do not assume localhost registration covers the deployed site. No deployment or provider production publishing was performed.

## Persistence and verification

`connection_flows` is a private server-only table with short-lived state hashes, browser hashes and PKCE verifier. Handshakes expire after ten minutes. Callback state is single use and bound to the authenticated owner/provider/browser. Save accepts only a flow ID, reads provider identity server-side and atomically saves the profile link plus existing `record_proof`. Existing saved profile fields are retained. Another member's active provider identity produces a collision and rolls back. Saved-flow retries are idempotent.

Run `node --conditions=react-server --test tests/profile-connections.test.mjs` for provider/state checks and `node --conditions=react-server tests/profile-connections-db.test.mjs` for real disposable-PostgreSQL atomic save, collision, retry and visitor privacy checks. The database test uses synthetic provider identity and no hosted database. Windows process restrictions may require workspace-authorized execution.

## Official references

- [Google web-server authorization](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Google consent configuration](https://developers.google.com/workspace/guides/configure-oauth-consent)
- [YouTube channels list](https://developers.google.com/youtube/v3/docs/channels/list)
- [YouTube quota costs](https://developers.google.com/youtube/v3/determine_quota_cost)
- [Discord OAuth documentation](https://github.com/discord/discord-api-docs/blob/main/developers/topics/oauth2.mdx)
- [GitHub OAuth app creation](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)
- [Twitch app registration](https://dev.twitch.tv/docs/authentication/register-app/)
- [Kick authorization](https://github.com/KickEngineering/KickDevDocs/blob/main/getting-started/generating-tokens-oauth2-flow.md)
- [X pricing](https://docs.x.com/x-api/getting-started/pricing)
- [Steam OpenID identity](https://partner.steamgames.com/doc/features/auth)
- [Riot access requirements](https://developer.riotgames.com/docs/faqs)
