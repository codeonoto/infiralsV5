# Owner-requested news media and Read controls

This update replaces the previous inline-logo/table direction at the owner's request. All seven original article records and their body fingerprints remain unchanged. The new media, source and formatting overlay is available only in the private development/loopback review. Owner visual/editorial review of this presentation is pending. It does not authorize publication or deployment.

## Result

- Related-reading and right-sidebar Read links now use the supplied primary-pill pattern: white text, a white arrow inside a translucent circle, teal on guide pages and rust on the SOUL page. The shared card renderer supplies the same treatment everywhere it is reused.
- Team names in the article remain emphasized text. Individual inline logos are removed. Existing logo assets/evidence are preserved but no longer rendered beside names.
- The SOUL standings table is replaced by KRAFTON's original [Instagram standings graphic](https://www.instagram.com/p/DeosFIRE6Of/). Its full-size local image and original-source link are available. An optional text list retains all sixteen original scores, including the six BMIC qualifiers, for readers who cannot use the image. The redundant result-summary table is hidden in this local story presentation.
- BMIC has an at-a-glance card: 30 October–1 November 2026, Mumbai, 16 teams, India/South Korea/Japan. These claims are supported by [KRAFTON India's official announcement](https://www.linkedin.com/posts/kraftoninc-india_kraftonforindia-gamingforindia-bgmi-activity-7485252349389643776-GtHg). No match start time, revised qualification rule or venue detail was invented.
- The requested [official BMIC teaser](https://www.instagram.com/p/DerTjuwDIyH/) loads only after Play BMIC teaser is clicked. The iframe uses no-referrer and a restricted sandbox. The direct original-video link remains available. There is no parent-page Instagram script or external player request on the initial render.
- The supplied BMIC lineup image was restyled with the built-in Imagegen tool in the cream/rust editorial theme and placed below the teaser. The esportsamaze mark is absent. All sixteen reference team tiles, flags, names and event-date text were visually checked against the attachment.

## Saved image assets and exact prompt

| Asset | Workspace path |
| --- | --- |
| Official standings original | assets/content/news-media/bmsd-standings-original.jpg |
| Official standings optimized | assets/content/news-media/bmsd-standings.webp — 1080 × 1440, 209,648 bytes |
| Generated BMIC original | assets/content/news-media/bmic-lineup-v1-original.png |
| Generated BMIC optimized | assets/content/news-media/bmic-lineup-v1.webp — 1122 × 1402, 279,796 bytes |
| Exact built-in image prompt | assets/content/news-media/bmic-lineup-v1-prompt.txt |

The public folder contains no new exports. Both image endpoints require development mode and a loopback Host. Original filenames and path traversal attempts fail closed. [Media source ledger](evidence/news-media-refresh/media-sources.json) retains primary URLs, access timestamps, the original scoreboard checksum, generation method and reference limitations. The owner-provided full foreign-team lineup is not independently confirmed by the official teaser caption; the new graphic is an editorial adaptation of the supplied reference, not an official new tournament announcement or proof of a fully checked roster. Source/brand rights must be resolved before any release.

## Validation

- 78 content/privacy/rendering/interaction tests passed, including the actual private SOUL render with zero tables/inline team images, the optional sixteen-score text list, first-click iframe behavior and the two guarded media endpoints.
- Lint has zero errors and the existing unrelated unused-variable warning in scripts/import-profile-game-catalog.mjs:35. TypeScript and the final isolated webpack build passed.
- 86 development and 116 isolated production HTTP checks passed. Draft HTML/RSC, metadata/sitemap, navigation, related/search eligibility and production preview/image routes remain private; Blog is unchanged.
- Browser checks at 1280 × 720 and 390 × 844 confirmed white button/icon text, circular icon backgrounds, teal/rust page colors, both article images loaded, zero inline team-logo images, zero news tables and no horizontal page overflow. Viewport overrides were reset. [Browser evidence](evidence/news-media-refresh/refresh-browser.json) and screenshots accompany this packet.
- The Instagram iframe loaded the verified organizer's embedded media preview/player. Play was attempted, but sustained inline playback was not established in this browser. The original post's caption and visible video were inspected directly. A browser-native download attempt failed; no replacement clip, external upload or provider setting change was used. The page keeps the official embed and direct link. Do not report inline playback as passed.
- Humanizer was applied to the new control labels and supporting copy. Underlying article claims and manual Minecraft/OBS workflow evidence were not rewritten or represented as newly tested.
- Normal development output/port 3001 remain untouched. Private preview is the selected worktree on loopback port 3003 with .next-profile-p5; build checks use .next-profile-p4 and only their own temporary loopback port 3002 server. No reset, clean, staging, commit, push or deployment.

## Owner review

[SOUL story](http://localhost:3003/dev/content-c1/review/N-ES-BMSD-2026) · [Guide button example](http://localhost:3003/dev/content-c1/review/G-MC-01)

The article/media presentation is ready for owner review. Individual publication consent, release wording, full guide manual checks and release authorization remain as previously recorded.
