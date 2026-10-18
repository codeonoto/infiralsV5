# Visitor Overview statistics parity

Owner request, 15 October 2026: show the Overview Stats and Game Activities cards on the saved visitor page.

The visitor now reuses `ProfileStoryStats` and `ProfileGameActivityCard` through `ProfileGlassOverview`, including story/FPS counts, running playtime/completion averages, and the category Games/Playtime radar. Empty libraries retain visitor empty states without owner editing controls.

Migration `20261015100000_member_profile_public_game_statistics.sql` extends the sanitized projection's `gameActivities` with `available: true` and `records`. Each metric record contains only gameId, title, category, hours and completion. It covers the whole library in the same order as the owner snapshot, independently of selected favourites. It excludes library row IDs, owner IDs, gamertags, account credentials, private names and DOB. Existing availability, blocking and member checks still gate the public RPC. Existing public game IDs/title/category and self-reported measurements are now available for all games contributing to these charts.

The migration rebuilds saved Overview projections and changes neither member content/library records nor revisions or release settings. Existing library saves rebuild the projection automatically. The narrow target-checked apply script verifies these invariants and the metric allowlist in a transaction. Dry-run and apply evidence are in `evidence/visitor-statistics-db-*-20261015.json`. No website deployment or GitHub push occurred.

Verification: `node scripts/run-profile-p2-services.mjs --visitor-stats` uses disposable actual Auth/Postgres/API/browser services to check seven games with no favourites, the metric allowlist and private-field exclusion, both shared charts, desktop/390px/320px overflow, and refresh to empty states after deletion. Evidence: `evidence/visitor-statistics-20261015.json`. The harness also runs P3 API regressions. Production build/typecheck and targeted ESLint passed. The connected 3001 visitor page was visually checked after application.

![Connected visitor page](../../../../output/visitor-overview-statistics.png)
