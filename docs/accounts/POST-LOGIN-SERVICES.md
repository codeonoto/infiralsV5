# INFIRALS services after login

Product proposal, 12 October 2026. This is planning, not implementation or deployment authorization. The editable companion is `POST-LOGIN-SERVICES.excalidraw`; six numbered panels have been added to the owner's open Excalidraw canvas without removing its existing content.

Current account context was checked against `IMPLEMENTATION.md` and `PROFILE-SETUP.md`. Local auth/profile onboarding exists; these community, gaming and wallet services remain proposed. The current profile setup document records the migration as applied. Current diagrams are indexed in [figma-uml/README.md](figma-uml/README.md).

## Recommended product promise

The first implementation target is the [profile frontend and backend plan](profile/README.md). It narrows this broader proposal: custom avatar/cover uploads, private-by-default profiles and opt-in public visitor links are included; friends, chat, coins, external verification and activity feeds remain later phases.

Create your gaming identity, find people to play with, complete a fresh challenge and unlock ways to express yourself. Returning should be worthwhile because friends, challenges and events improve, rather than because staying online produces unlimited currency.

Member home should show today's challenge, friends or squads, upcoming events, personal progress and a compact rewards panel. Avoid presenting every future feature as an equal navigation destination.

## Member and profile flow

Sign in → finish onboarding → choose interests and visibility → member home → play, connect or edit profile → validated progress → next challenge or friend invitation.

Profile editor:

- Avatar, cover, display name, unique handle, short bio and optional pronouns.
- Favourite games, platforms, play style, language, broad availability and looking-for-group preferences. Precise location is unnecessary.
- Choose approved themes; reorder, hide and pin showcase sections. No unrestricted HTML, scripts or arbitrary embeds.
- Connected game cards, social links, achievements, squads, pinned highlights and optional INFIRALS activity timeline.
- Public, friends-only or private visibility per supported section. Online presence and activity sharing are opt-in.
- Preview as visitor before saving. Server reads enforce visibility; hiding a section visually is insufficient.
- Visitors can add a friend, invite to a game, block or report. Messaging defaults to accepted friends; users control invitations.
- Email, authentication identities/tokens, consent records and wallet transaction history stay in the private account area. Public profile data should be separate from the existing owner-only account profile records.

The activity feed initially covers INFIRALS activity. External game activity is a separate integration requiring permitted API access. A username typed into a game card is self-added, not verified ownership.

## XP, Coins and leaderboards

Use two distinct systems:

| Track | Earn | Buy | Spend | Ranking |
| --- | --- | --- | --- | --- |
| XP | Eligible verified participation | No | No | Level and season progression |
| INFIRALS Coins | Capped eligible rewards | Later, subject to review | Approved cosmetic catalogue | Eligible earned activity only, never balance or purchases |

Coins have no proposed cash-out, transfer market or monetary-return promise. Prices, reward values, caps, expiry and redemption catalogue are TBD. Buying coins must have a clear deterministic use such as profile cosmetics. Do not sell packs before that use exists.

Reward flow: authenticated action → eligibility and game checks → duplicate/fraud checks → atomic ledger entry → balance/progress update → leaderboard notification. The browser never decides the credited amount. Every reward references its source event; repeat requests cannot issue it again. Record earned, purchased, spent, refunded and reversed amounts separately. Refunds and fraud adjustments require traceable reversals, not erased history.

Boards: daily/weekly validated arcade scores, chess rating after sufficient games, season XP, weekly eligible earned coins and friends-only views. Explain what each board counts; deterministic tie rules are TBD. Purchased coins never improve rank. Spins and referrals should not improve skill boards. Moderation can hold suspicious scores before publication; the server remains the source of truth for realtime updates.

Referral proposal: invite → new verified member → onboarding → eligible real activity → abuse review/cooldown → one capped reward. No rewards merely for visits, duplicate accounts or self-referrals; no multi-level earning chain. Eligibility window and caps remain TBD.

Optional spin proposal: one free server-selected spin per configured day, capped non-cash rewards and published probabilities. No purchasing extra spins, staking coins or jackpots in the initial proposal. A fixed daily reward is a simpler alternative to test first. Both require classification and age/region review before launch; this proposal is not a legal clearance.

## Games and practical hosting

The website can remain on Vercel. Game rendering and input run in the user's browser; Vercel serves the site/assets and handles authenticated API requests. This does not host or stream Steam/Epic/Xbox commercial games.

Begin with one polished original runner, puzzle, memory or reaction game. A Geometry-Dash-style mechanic needs original branding, art, levels and licensed/original music. Use seeded runs, input traces/replays and impossible-score checks; these reduce cheating but do not make browser games cheat-proof. Limit valuable rewards until validation is credible.

Add chess next: legal moves, clocks, resignation, abandonment, reconnect and accepted results are server-controlled. Ludo follows: server-generated dice, legal turns, saved match state and reconnect. Turn-based games are a more manageable starting point than high-frequency competitive action games.

Proposed first architecture: Vercel Next.js + Supabase Auth/Postgres + Supabase Realtime for authorized message/state notifications. Persist messages/results and reward transactions; presence is ephemeral. Channel membership must be checked. Realtime transport alone does not validate moves, prevent cheating or award coins.

Current Vercel documentation supports WebSockets in public beta on all plans. Connections end at function-duration limits and reconnects may reach a different instance. Store authoritative matches outside process memory; use shared coordination/pub-sub for rooms. This native option can be evaluated, while managed realtime can simplify the first chat/board implementation. A dedicated room service is a later option if latency, coordination or load needs it, not an automatic requirement for every game.

Plan for connection, database, storage and bandwidth limits. Vercel Hobby is restricted to personal non-commercial use; a commercial coin-sales launch needs an eligible hosting plan. A budget cannot be promised until concurrency, traffic and feature usage are known.

## Game-account connections

| Provider | Proposed first behavior | Conditions |
| --- | --- | --- |
| Steam | First verified game-account integration | OpenID proves SteamID; other data needs permitted API access and respects user privacy |
| Riot | Self-added Riot ID first; official RSO later | Approved production application and RSO access required; game policies apply |
| Xbox | Self-added gamertag first | Investigate approved companion-service access; Microsoft login alone does not establish access to Xbox stats |
| Epic | Self-added display card first | Epic Account Services eligibility, brand review, scopes and consent; full library/activity access is not promised |
| Socials | User-selected public links | Linking a URL is distinct from verifying account ownership |

Use stable provider IDs when officially verified. Prevent one verified external account from being attached to multiple unrelated member accounts; conflict/merge handling requires separate requirements. External-account linking is not automatic auth-account merging. Offer hide, disconnect and last-sync status; keep provider tokens server-side and remove/revoke access where supported. Request only needed scopes, and never request external platform passwords on INFIRALS.

## Phased launch and reasons to return

1. Profile editor/visitor preview, discoverable members and friend requests, one arcade game, daily mission, capped earned coins, a small cosmetic catalogue and weekly board. Block/report and moderation are part of launch.
2. Friends-only chat, chess, squads/LFG, creator challenges/events, qualified referrals and graceful streaks.
3. Ludo, official Steam linking, seasonal leagues and further platform integrations after permission approval.
4. Cosmetic coin purchases only after pricing, refund handling, payment-provider acceptance and legal review. Optional free spins after the same product review.

Other experiments: a shared daily puzzle seed, beat-your-own-best replay, a friends rematch, a squad weekend goal, a creator-hosted challenge, event RSVP reminders and member-curated highlights. Message-spam, tab-open time and endless repeat plays should not generate currency. Optional reminders and streak grace days respect members' time.

Measure D1/D7 retention, challenge completion, meaningful friend connections, repeat play, moderation load and reward abuse. These are proposed measurements, not existing INFIRALS metrics. Expand when users return for the experience, not simply when more rewards are issued.

## Decisions before implementation

Target age and regions; moderation owner and process; monthly budget/concurrency; first game; reward caps and value; cosmetic catalogue; privacy defaults; provider priorities; payment eligibility; retention/deletion policy. Public chat, voice, direct coin transfers, paid competition and cash-out are outside this initial proposal.

India's online gaming framework means coin staking, purchased entry or paid random rewards require particular care. Calling a token an INFIRALS Coin or removing cash-out does not establish legality. Obtain a review of the actual game/economy and applicable classification/registration requirements before offering it. Cosmetic-only purchases are a proposed direction, not a legal determination.

## Verified sources

- [Vercel WebSockets: beta, reconnect and persistent state](https://vercel.com/docs/functions/websockets)
- [Vercel Hobby plan and non-commercial restriction](https://vercel.com/docs/plans/hobby)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)
- [Steam authentication and OpenID](https://partner.steamgames.com/doc/features/auth)
- [Riot RSO eligibility](https://support-developer.riotgames.com/hc/en-us/articles/22801670382739-RSO-Riot-Sign-On)
- [Epic Account Services brand review](https://dev.epicgames.com/docs/epic-online-services/accounts-and-social/eos-epic-account-services/brand-review/brand-review-intro)
- [Xbox companion experiences and service-access policies](https://learn.microsoft.com/en-us/gaming/gdk/docs/store/policies/pc/live-policies-pc?view=gdk-2604)
- [MeitY online gaming Act and 2026 rules](https://www.meity.gov.in/documents/act-and-policies/promotion-andregulation-of-online-gaming-act-2025-and-its-corrigenda-kTMxQjMtQWa?pageTitle=Promotionand-Regulation-of-Online-Gaming-Act%2C-2025-and-its-Corrigenda)
