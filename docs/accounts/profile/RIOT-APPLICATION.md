# INFIRALS Riot / VALORANT application

Status: cancelled by the owner on 16 October 2026. Riot connection is removed from the profile UI. VALORANT remains available with manual gamertag, playtime and rank. This document is an archived draft, not active setup instructions. The application form was filled in Chrome but was not submitted. Riot production API and Riot Sign On (RSO) approval are required before real player linking can work. No Riot OAuth implementation or approved credentials are currently configured by this document.

## Developer portal fields

Product name: INFIRALS

Game: VALORANT

Product type: public community website with optional player profiles. Request production access, not a personal key.

Public product URL: https://infirals.in (brand website; the member-profile prototype is currently local). Do not describe unpublished profile features as available at this URL. Supply a separately approved reviewable prototype, mockups, or flow document to the reviewer. Deployment remains on hold.

Description for the application:

> INFIRALS is a gaming community website. We are developing an optional VALORANT profile integration where signed-in members explicitly choose to connect their own Riot account through Riot Sign On. After consent, we intend to display the member's Riot ID and latest available competitive tier from their completed competitive matches, with the match timestamp. This is a last-recorded rank, not a guarantee of the player's live rank or RR. Members can instead enter a self-reported rank; manually entered values will be clearly distinguished from imported data. The integration will not expose player-specific data for users who have not opted in. It will not access the game client, provide live tactical assistance, scout opponents, calculate hidden MMR, or track the in-game store. The prototype is in local development; production API and RSO approval are requested before enabling real account linking.

Requested initial access: ACCOUNT-V1 identity through RSO; VAL-MATCH-V1 match list and match details. Public content assets for rank badges. No inventory, balances, purchases, chat, or game-client access.

Proposed flow: Profile → Connections → Connect Riot → explicit sharing notice → Riot-hosted login and authorization → verified Riot ID → My Games → VALORANT → Auto / Manual rank → preview → Save changes. Cancel must discard the draft. Imported rank includes its source match time. Disconnect removes linking and stops future syncs. Retention/deletion implementation must be completed before launch.

Required visible consent text before linking:

> Connecting Riot lets INFIRALS retrieve your VALORANT identity and permitted match statistics. If you choose to display them on your public profile, other visitors can see those statistics. You can disconnect your account to stop future updates.

## Credentials after approval

Only enter values into `.env.local` / the server's secret environment; never paste them into chat or use NEXT_PUBLIC names:

- `RIOT_API_KEY`: approved production API key. A development key does not enable VALORANT RSO.
- `PROFILE_CONNECT_RIOT_CLIENT_ID`: issued RSO client identifier.
- `PROFILE_CONNECT_RIOT_CLIENT_SECRET`: issued RSO client secret, if Riot assigns a confidential client using client-secret authentication.
- `PROFILE_CONNECT_RIOT_REDIRECT_URI`: exact callback URL agreed with Riot. Proposed path: `/api/member-profile/connections/riot/callback`. The route is not implemented yet; do not claim it is live or register an assumed localhost URL without confirming Riot's requirements.

A production key and an RSO client are separate approvals/configuration. Adding environment values alone does not activate a working integration. Confirm Riot's assigned authentication method, approved scopes, token endpoints, and callback requirements before implementing the adapter.

## Pricing and references

The current public developer flow does not list a per-request charge. This is not a contractual guarantee of permanently free access. Hosting and database costs are separate. Do not accept paid terms without the owner's explicit approval.

- https://developer.riotgames.com/docs/valorant
- https://developer.riotgames.com/docs/portal
- https://developer.riotgames.com/terms

Portal blocker observed during setup: local browser use is disabled in Codex Work settings. No application was submitted, no terms were accepted, and no credentials were generated.
