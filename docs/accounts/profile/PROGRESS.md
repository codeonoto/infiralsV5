# INFIRALS progression

Local website code and the configured profile database are connected. No website or Worker deployment is performed by this change.

## Rules

- Level starts at zero. Each upgrade to levels 1–5 costs 500 XP; upgrades to levels 6–10 cost 1,000 XP; every upgrade above 10 costs 2,000 XP. Level 5 starts at 2,500 lifetime XP and level 10 at 7,500 lifetime XP. XP is never spent or removed when editing a profile.
- Each saved profile field (display name, first name, last name, bio, pronouns, location) earns 100 once. All six currently completed earn another 100 once. Empty values and `none` pronouns do not qualify.
- First saved character and first saved music each earn 100 once.
- Each catalog game ID earns 100 once, including Steam imports. Deleting/re-adding does not repeat the reward.
- Edit favourites earns 50 for each of six filled slots, capped at 300 lifetime XP. Replacing a favourite does not repeat the reward. My Games' separate favourite boolean earns nothing.
- Each social/gaming provider earns 100 for adding a connection and another 100 when the server stores verified ownership. Disconnect/reconnect never repeats either award. Manual labels/counts are not verification.
- Discord, Google and email sign-in methods each earn 100 once. These are separate from public social connection rewards.
- Daily check-in earns 50 once per calendar day in Asia/Kolkata, reset at midnight. Missed days reset the streak. Streaks do not award extra XP.
- Existing eligible state is credited once by the migration. Activity charts show the actual credit date; historical activity is not invented.

## Storage and privacy

`member_profile.xp_events` uses `(owner_id, reward_key)` as the primary key. Database triggers award from saved server data; clients cannot set XP, invoke award functions or insert events. Account deletion cascades to XP events. Daily claims use a server-generated date, so retries and simultaneous requests share the same reward key.

Owner responses include categories, achievements, seven daily chart totals and claim status. Public profiles expose only total XP, level, next-level progress and achievement counts. Private event keys, providers, claim history and profile completion fields are not public.

Achievements reflect real milestones. Level rewards remain unavailable behind a blurred horizontal path. Generated ivory/olive side-wing frames share the same rounded number plate. Frames change at levels 0, 10, 25, 50 and 100; level 100 keeps its frame above that until more tiers are introduced. Source artwork and generation prompts are in assets/profile/level-frames-wings.

## Migration and checks

Migration: `supabase/migrations/20261018090000_member_profile_progress.sql`.

`node scripts/profile-progress-db.mjs --check` applies and validates in a transaction, then rolls it back. `--apply` commits the migration and eligible-state backfill. The script checks the configured project target, uses the configured database CA, and never prints credentials. Synthetic reward checks and daily test claims are rolled back in both modes.

`node --test tests/profile-progress.test.mjs` checks level boundaries. Database evidence is saved under `docs/accounts/profile/evidence/progress-db-*-20261018.json`.

Apply the migration before releasing the website code in another environment. Browser appearance and provider click-through require separate user-authorized verification; successful build and DB tests do not replace these checks.

## Progress dashboard

Desktop uses three cards in the first row (XP, next frame, daily check-in), two equal-width cards in the second row (activity and tabbed achievements), and a horizontal coming-soon rewards path in the third row. Achievements, XP sources, pending missions and history share the detail card. Missions/history paginate six tiles in two columns. No calendar or separate Journey section. Mobile uses the shared vertical scroll area and a rewards path constrained to the card width.

Missions are based on missing lifetime reward keys; removing a rewarded detail never offers a repeat reward. These fields remain owner-only.

## Connections

Repository instances share a bounded two-connection pool per configuration in each runtime. Hosted member-profile requests use the configured Supabase shared pooler in transaction mode (port 6543), with the same application role, verified TLS, and transaction-local role/JWT settings. This avoids reserving a server connection for every serverless client session. Administrative migration scripts keep their explicitly configured connection.
