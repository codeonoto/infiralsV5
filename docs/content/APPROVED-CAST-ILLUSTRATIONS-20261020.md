# Approved character illustrations — 20 October 2026

Seven illustrations now use the owner-approved miniature characters. The original covers remain selected and byte-for-byte unchanged. Article copy, publication-date display and private release state are unchanged.

Default cast selection uses the first N characters from SBlock, Aruhi, BEASTwyy, Rashmi, Rupesh, Darky. For BMSD the owner explicitly requested four boys: SBlock, BEASTwyy, Rupesh and Darky. Its calendar remains hidden.

| Article | Cast | Original, optimized export and prompt record |
| --- | --- | --- |
| G-MC-01 | sblock, aruhi, beastwyy | [java-smp-server-setup](../../assets/java-smp-server-setup-illustrations/TEAM-ILLUSTRATION-V2.json) |
| G-MC-02 | sblock, aruhi | [paper-server-plugins](../../assets/paper-server-plugins-illustrations/TEAM-ILLUSTRATION-V2.json) |
| G-CR-01 | sblock | [obs-first-recording](../../assets/obs-first-recording-illustrations/TEAM-ILLUSTRATION-V2.json) |
| G-CR-02 | sblock | [first-gaming-video](../../assets/first-gaming-video-illustrations/TEAM-ILLUSTRATION-V2.json) |
| G-ES-01 | sblock, aruhi, beastwyy, rashmi | [first-esports-tournament](../../assets/first-esports-tournament-illustrations/TEAM-ILLUSTRATION-V2.json) |
| G-ES-02 | sblock, aruhi, beastwyy, rashmi | [esports-team-practice](../../assets/esports-team-practice-illustrations/TEAM-ILLUSTRATION-V2.json) |
| N-ES-BMSD-2026 | sblock, beastwyy, rupesh, dark | [soul-win-bmsd-2026](../../assets/soul-win-bmsd-2026-illustrations/TEAM-ILLUSTRATION-V2.json) |

Every selected PNG was generated using built-in image_gen with the installed ian-xiaohei-illustrations workflow and owner-provided character overrides. Each folder retains earlier artwork and the selected PNG/WebP; TEAM-ILLUSTRATION-V2.json records source filenames, casts, dimensions, compression and final prompts (or an effective instruction summary where marked). Character reference originals are in assets/team-miniatures-illustrations/. The selected image map is src/content/editorial/illustrations.ts.

These scenes are symbolic illustrations. They are not evidence of actual event participants or footage. New artwork stays in private assets and uses the existing development-plus-loopback image route; no public release or deployment was performed.

Validation:
- ESLint and TypeScript passed.
- 36 content/editorial/asset checks passed, including the default cast prefix and the BMSD cast exception.
- All seven local article and image requests returned 200 with the expected selected image. [HTTP evidence](evidence/approved-cast-http-20261020.json).
- All seven cover hashes match the pre-change baseline. [Cover evidence](evidence/approved-cast-covers-20261020.json).
- Desktop rendered review covered the BMSD hero, Minecraft setup, OBS recording and tournament entry. Images loaded, BMSD calendar was absent, and BMSD had no horizontal page overflow. No mobile browser capture was performed this turn.
- Isolated webpack production build passed and generated 44 static pages.

Desktop proof images are in C:/Users/onoto/.codex/visualizations/2026/10/20/01a157e8-9ab1-7cc3-a7c4-d59058251eed/: bmsd-approved-four-boys.png, minecraft-approved-team.png, esports-approved-team.png, creator-approved-sblock.png.
