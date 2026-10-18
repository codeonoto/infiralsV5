# Remaining connection setup, 15 October 2026

Discord amendment: its current setup uses the existing Supabase Discord sign-in provider and `linkIdentity`, with an optional public-display setting. Follow [Discord sign-in connection](DISCORD-SIGNIN-CONNECTION.md); the standalone Discord profile callback/credentials described below are superseded.

Owner direction: set up the free integrations first. Paid integrations can receive manual, visibly unverified linking in a later change. This document is a setup plan; it does not authorize purchases, deployments, publication or automatic acceptance of provider terms.

## Cost and implementation status

“Free” below means basic developer registration/account identity APIs do not require a paid API subscription in the documented standard setup. Provider limits, eligibility and review still apply. It does not promise unlimited statistics access.

| Provider | Access/cost | Current INFIRALS implementation | Next action |
| --- | --- | --- | --- |
| YouTube | Standard quota | Connected and subscriber count verified | Complete |
| Discord | Basic OAuth, no paid plan required | Adapter ready, credentials needed | Set up now |
| GitHub | Basic OAuth, no paid plan required | Adapter ready, credentials needed | Set up now |
| Twitch | Basic OAuth, no paid plan required; 2FA | Adapter ready, credentials needed | Set up now |
| Kick | Public developer OAuth; 2FA and platform limits | Adapter ready, credentials needed | Set up now |
| Steam | OpenID identity; no API key required for Steam ID | Adapter ready | Connect account and verify Save |
| Website | No provider API cost | URL form ready | Enter website |
| X | Pay-per-use API/credits | Adapter exists but paid reads can apply | Manual later; buy nothing |
| Instagram | Professional account API; review/eligibility | Adapter not implemented | Eligible professional-account integration later; personal-account manual later |
| LinkedIn | Self-service OpenID product; request access | Adapter not implemented; public profile URL/follower data not provided by basic OIDC | Request product, then implement suitable connection contract |
| Epic | Epic Online Services advertised free; product/use-case/review requirements | Adapter not implemented | Confirm this community website is eligible before setup/implementation |
| Riot | Production application and separate RSO approval | Adapter not implemented | Apply/review first; not an instant self-service connection |
| Xbox | Official Xbox services onboarding/access | Adapter not implemented | Confirm approved website use case; generic Microsoft sign-in does not prove Xbox identity |
| PlayStation | Partner-controlled access | Adapter not implemented | Confirm partner/API eligibility; no unofficial token scraping |

## Common local settings

Homepage for local app registrations: `http://localhost:3001`.

Register the exact callback, including path, on the matching provider. These callbacks are separate from Supabase login callbacks; preserve existing sign-in settings. Client secrets belong only in ignored `.env.local`, never chat, public files or `NEXT_PUBLIC_*` variables.

After any provider is configured: open localhost → Public profile → Connections → choose provider → Connect → finish provider sign-in/consent → return → review identity → Save connection → reload and verify visitor profile. A ready adapter is not proof of a successful remote connection. Basic account linking is distinct from follower counts, game libraries, ranks and statistics; those need their own supported API permissions and implementation.

## 1. Discord

1. Open [Developer Portal](https://discord.com/developers/applications). If the existing INFIRALS Discord application is available, use it after checking it is the intended application; otherwise create a dedicated application named INFIRALS Profile Connections.
2. Open **OAuth2** and add `http://localhost:3001/api/member-profile/connections/discord/callback` under redirects. Preserve existing redirects.
3. Obtain the application/client ID and client secret. This feature does not need a bot token or privileged bot intents.
4. Configure `PROFILE_CONNECT_DISCORD_CLIENT_ID` and `PROFILE_CONNECT_DISCORD_CLIENT_SECRET` locally.
5. The implemented flow requests only `identify`. Finish the common local verification flow.

[Official OAuth guide](https://discord.com/developers/docs/topics/oauth2).

## 2. GitHub

1. Open [Developer settings](https://github.com/settings/developers) → **OAuth Apps** → **New OAuth App**.
2. Name: INFIRALS Profile Connections. Homepage: `http://localhost:3001`.
3. Authorization callback: `http://localhost:3001/api/member-profile/connections/github/callback`.
4. Register the app and obtain/generate the client secret.
5. Configure `PROFILE_CONNECT_GITHUB_CLIENT_ID` and `PROFILE_CONNECT_GITHUB_CLIENT_SECRET` locally, then run the common verification flow.

No repository permissions or GitHub changes are needed. [Official app registration](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app).

## 3. Twitch

1. Open [Developer Console](https://dev.twitch.tv/console/apps). Twitch requires a verified email and two-factor authentication; the account owner completes security setup.
2. Register an application with an available INFIRALS name and category appropriate to website account integration, normally Website Integration.
3. Add `http://localhost:3001/api/member-profile/connections/twitch/callback` to OAuth redirect URLs.
4. Use a confidential server application where client type is requested. Open Manage to obtain the client ID and create a secret. Do not rotate an existing shared secret casually; generating a replacement can invalidate the old one.
5. Configure `PROFILE_CONNECT_TWITCH_CLIENT_ID` and `PROFILE_CONNECT_TWITCH_CLIENT_SECRET` locally, then run the common verification flow.

The implemented identity flow does not request email. [Official registration and 2FA requirements](https://dev.twitch.tv/docs/authentication/register-app/).

## 4. Kick

1. Sign in to Kick and enable 2FA if necessary.
2. Open **Account Settings → Developer**. Use [Kick's app setup guide](https://github.com/KickEngineering/KickDevDocs/blob/main/getting-started/kick-apps-setup.md) to find the current developer page.
3. Create an app named INFIRALS Profile Connections and register `http://localhost:3001/api/member-profile/connections/kick/callback`.
4. Obtain its Client ID and Client Secret; the implemented OAuth flow requests `user:read`.
5. Configure `PROFILE_CONNECT_KICK_CLIENT_ID` and `PROFILE_CONNECT_KICK_CLIENT_SECRET` locally, then run the common verification flow.

## 5. Steam

No developer app/key is required for the current Steam ID connection. Click Steam under Gaming → Connect Steam → sign in/Steam Guard → authorize → return and Save connection. Without a Web API key this flow confirms the Steam ID; it does not promise persona-name lookup or owned-game imports. [Official Steam OpenID documentation](https://partner.steamgames.com/doc/features/auth).

## Conditional free services and restricted platforms

### LinkedIn

Create/select an app in [LinkedIn Developers](https://www.linkedin.com/developers/apps), provide the organization/page association requested by the portal, and request **Sign in with LinkedIn using OpenID Connect** under Products. Once available, implement the callback and identity/public-URL contract before adding local credentials. Basic OIDC provides lite profile information, not follower counts or guaranteed public vanity URLs. It authenticates the LinkedIn account and is not identity/KYC verification. [Official product documentation](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2).

### Instagram

The official API targets professional Business/Creator accounts. For an eligible account, create/select a Meta app, configure Instagram API with Instagram Login, add app tester roles for local tests and request the appropriate permissions/review for external accounts. Confirm the exact current portal requirements before registering callbacks because the INFIRALS adapter is not yet implemented. Ordinary personal accounts cannot be promised this API connection. Do not convert a user's account type automatically. [Meta-published API overview](https://www.postman.com/meta/instagram/folder/u4g5a2a/instagram-api-with-facebook-login), [Instagram Login documentation](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login).

### Epic Games

Epic Online Services is advertised as free. Begin by checking whether Epic Account Services permits this standalone community website use case; game-service availability does not by itself establish eligibility for a general website. If eligible, use Epic Developer Portal → organization/product → Epic Account Services → application, brand settings and client policy, then implement the supported authorization contract and request required review. No Epic integration is currently active in INFIRALS. [Official free-services overview](https://onlineservices.epicgames.com/), [FAQ](https://onlineservices.epicgames.com/faq).

### Riot Games

Register the product in [Riot Developer Portal](https://developer.riotgames.com/), prepare the required functioning website and policy pages, apply for production approval, then request an RSO client through the approved application. A developer API key alone does not enable RSO. No public deployment is authorized by this plan. [Official RSO access requirements](https://developer.riotgames.com/docs/faqs).

### Xbox and PlayStation

Check [Xbox official onboarding](https://learn.microsoft.com/en-us/gaming/game-publishing/onboarding/overview) and [PlayStation Partners](https://partners.playstation.net/) for eligibility for the intended website use case. These are access/partnership gates, not services that can simply be labelled paid and unlocked with an API purchase. Do not use Microsoft login as a substitute for proving Xbox identity, or unofficial PlayStation authentication-cookie extraction. Until an approved integration exists, later manual profile handles can be offered as unverified.

### X

X API uses pay-per-usage credits. Leave API activation and purchases out of this free setup. Add manual username/profile linking in the later owner-requested manual-linking change, clearly unverified. [Official pricing](https://docs.x.com/x-api/getting-started/pricing).

## Recommended order

Discord → GitHub → Twitch → Kick → Steam verification. Then review LinkedIn/Instagram/Epic eligibility and missing implementations. X manual linking and any other agreed manual-only providers are a separate later change.
