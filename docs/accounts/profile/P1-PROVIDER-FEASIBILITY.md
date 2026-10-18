# Profile provider feasibility review

Research date: 13 October 2026. Planning only; no provider registrations, credentials, paid access, linking or deployment performed. Documented support is not proof that INFIRALS has an approved/configured application.

## Music recommendation, awaiting owner decision

Save one validated Spotify track or playlist reference in the profile and render the official Spotify Embed for the visitor. No Spotify account connection is needed just to save a public content link. Preserve the profile card shell; playback is provided by Spotify's visible player, not a hidden audio source behind an unrelated custom player. Offer Open in Spotify and let the visitor initiate playback. Do not promise full tracks for every visitor or autoplay.

Official sources:

- [Embeds](https://developer.spotify.com/documentation/embeds) and [Creating an Embed](https://developer.spotify.com/documentation/embeds/tutorials/creating-an-embed) document interactive track/playlist embedding.
- [Troubleshooting](https://developer.spotify.com/documentation/embeds/tutorials/troubleshooting) documents preview-only playback in some circumstances.
- [Web Playback SDK](https://developer.spotify.com/documentation/web-playback-sdk) and [reference](https://developer.spotify.com/documentation/web-playback-sdk/reference) cover authenticated custom streaming, Premium requirements and commercial-use restrictions.
- [Quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes): new development-mode apps require a Premium app owner and allow up to five allowlisted authenticated users. Broader access requires Spotify approval; published eligibility includes a registered organization and at least 250k monthly active users. Do not confuse Web API quotas with the basic Embed flow.

An owner-connected playlist picker and custom authenticated full streaming are separate later capabilities. A profile owner's authorization must never be shared with visitors to stream on that owner's behalf. Local audio object URLs currently used in the fixture cannot serve saved tracks to another visitor.

## Ownership verification rollout recommendation

Verification means provider-account control, not real-world identity, endorsements or accuracy of self-reported game statistics. Manual entries receive no badge. Identity edits invalidate the badge; disconnect/revocation and collision handling need final contracts.

| Provider | Research evidence and recommendation |
| --- | --- |
| Discord | First candidate. [OAuth2](https://discord.com/developers/docs/topics/oauth2) and [official User resource](https://github.com/discord/discord-api-docs/blob/main/developers/resources/user.mdx) support obtaining the authorizing account via identify and /users/@me. Match stable provider ID rather than a typed handle. |
| GitHub | First candidate. [User REST API](https://docs.github.com/en/rest/users/users#get-the-authenticated-user) returns the authenticated account. App registration and minimum permissions still required. |
| Twitch | First candidate. [Get Users](https://dev.twitch.tv/docs/api/reference/#get-users) with a user access token and no requested identities returns the authorizing user. |
| Steam | First candidate. [OpenID browser authentication](https://partner.steamgames.com/doc/features/auth#website) documents linking a SteamID to an existing third-party account. OpenID linking alone does not authorize arbitrary library/stat access. |
| YouTube | Next candidate, pending OAuth scope/review setup. [Channels list](https://developers.google.com/youtube/v3/docs/channels/list) with mine=true identifies channels owned by the authorized user. Google login alone does not prove a typed YouTube channel is theirs. |
| Kick | Next candidate, pending endpoint/setup validation. [Official OAuth flow](https://docs.kick.com/getting-started/generating-tokens-oauth2-flow) documents user authorization and user:read; complete stable-account lookup still needs validation before committing release coverage. |
| LinkedIn | Conditional. [OIDC](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2) authenticates an account but explicitly does not verify real-world identity. Do not badge an arbitrary pasted vanity URL solely from an OIDC subject; reliable profile association remains unresolved. |
| Riot | Approval-dependent. [RSO FAQ](https://developer.riotgames.com/docs/faqs) and [VALORANT docs](https://developer.riotgames.com/docs/valorant) require an RSO client/production access process. Manual first unless reviewed access becomes available. |
| Epic | Approval-dependent. [Brand review](https://dev.epicgames.com/docs/epic-online-services/accounts-and-social/eos-epic-account-services/brand-review/brand-review-intro) restricts unreviewed applications to organization members. [Auth introduction](https://dev.epicgames.com/docs/epic-online-services/accounts-and-social/eos-epic-account-services/auth-interface/auth-guide/auth-intro) documents authentication, not arbitrary other-game stats. |
| Xbox | Conditional, manual first. [Title website authentication](https://learn.microsoft.com/en-us/gaming/gdk/docs/services/fundamentals/s2s-auth-calls/service-authentication/live-website-authentication) documents registration/XSTS and title services. Generic Microsoft sign-in alone is not Xbox-handle proof. INFIRALS entitlement is unverified. |
| PlayStation | Manual first. Public [partner portal](https://partners.playstation.net/) did not establish a generally available account-linking contract in this review. Do not label impossible, use unofficial credential flows or promise supported verification without evidence. |
| Instagram / X | Manual first pending targeted official access, account-type, approval and cost verification. Search results did not establish sufficient current release feasibility; no claim that OAuth is unavailable. |
| Website | Manual first. No universal OAuth provider exists for arbitrary websites. A future domain-control challenge would be a separate verification mechanism and would not prove arbitrary page authorship. |

This is a proposed sequence, not an approved release commitment. Provider setup, costs and review readiness must be confirmed before implementation; the first release must retain manual entries if verification is unavailable.
