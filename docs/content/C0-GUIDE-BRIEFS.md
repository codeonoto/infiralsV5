# Six guide briefs — C0

19 October 2026. Yeh briefs hain, articles ya approved testing claims nahi. Titles/paths proposed in [registry](C0-BLUEPRINT.md). All six: English article, India-first beginner, global reader welcome, free public access. Actual author/reviewer/tester names, versions, test dates and evidence are TBD. Owner guide approval mandatory. No fabricated bylines, benchmarks, participant feedback or results.

Source destinations below are research starting points, not sources read or verified in C0. C3 mein exact official document URL/title/version/access date aur supported claim capture karna; current policies/version guidance verify before writing. Screenshots original or permission-cleared, with alt text, actual environment/version and capture date; redact secrets/private data. Screenshots are useful evidence, not mandatory decoration for every heading.

## G-MC-01 — Set Up Your First Java SMP Server

- Path: `/guides/minecraft/java-smp-server-setup`.
- Audience/problem: small friend-group ka first-time admin; server files, Java compatibility aur safe joining ka clear path chahiye. Budget/host capacity assume nahi karna.
- Scope/outcome: one small Java SMP baseline with clean startup, join, whitelist, save/stop and backup/restore checks. Paper as proposed documented server choice, not a claim of best performance. Bedrock/crossplay is a clearly separate future topic; no unsupported compatibility promise.
- Outline: (1) Java vs Bedrock and local vs hosted choice; (2) requirements/version matrix from official docs; (3) trusted download and dedicated folder; (4) first start and read EULA; (5) minimal properties, whitelist/operator access; (6) local join then optional trusted remote-host path; (7) graceful save/stop, backup and disposable restore; (8) troubleshooting startup/join/version failures; (9) next guide and community help.
- Sources to collect: [Minecraft server download](https://www.minecraft.net/en-us/download/server), linked current EULA; [Paper docs](https://docs.papermc.io/) getting started, supported Java versions, configuration and backups. Verify exact versions together, not independently assumed latest.
- Evidence plan: disposable local directory/world; record OS, Java/server/client versions, launch command and log; actual same-version join with owner/client evidence if unavailable locally; denied unlisted join if feasible; stop/restart and restore test. Screenshots: startup ready log, redacted whitelist/config, actual client join and restored world. No public port exposure/provider change in a test without separate scope.
- Completion boundary: startup-only evidence cannot establish multiplayer/remote access. Mark owner client/host evidence pending or label documented-only branch; do not imply lag-free hosting. Hardware/RAM values need measured setup context, not universal promises.
- Contributors: real writer, owner reviewer, named server/client tester; names and actual machine access TBD. Owner confirms intended local/hosted path before C3 testing.
- Related: G-MC-02 first; populated Minecraft topic as fallback. Existing `/realms` only as labelled closed-server history, never a live server invitation. Optional relevant INFIRALS Discord for help, no promise of technical support.

## G-MC-02 — Install and Troubleshoot Paper Plugins Safely

- Path: `/guides/minecraft/paper-plugin-installation-troubleshooting`.
- Audience/problem: beginner with running Paper server; plugin will not load or conflicts after install.
- Scope/outcome: choose one legitimate plugin, inspect compatibility/dependencies, back up, install/restart, verify expected behavior, diagnose and roll back. No paid plugin endorsement, hot-reload guarantee or copied production setup.
- Outline: (1) plugin vs mod vs datapack; (2) trusted release and version/dependency checks; (3) backup before change; (4) install one plugin with documented restart; (5) verify logs and a player-facing action; (6) config/permission basics; (7) missing dependency, incompatible version and config failure; (8) isolate on test copy and restore; (9) next steps. Lag diagnosis distinguished from an unmeasured performance claim; crossplay requires its own version/auth evidence later.
- Sources: [Paper docs](https://docs.papermc.io/) plugin installation/troubleshooting; selected plugin's actual maintainer release notes/install docs and issue tracker. Plugin selection/name/version is TBD, not a fabricated recommendation.
- Evidence: disposable server based on G-MC-01; exact server/Java/plugin/dependency versions + download provenance; clean start, valid install/player action, one reproducible safe failure, removal/restore. Screenshots: successful load, actual action, redacted failure log and recovery. Avoid intentionally dangerous plugins or breaking a live server.
- Acceptance: observed failures separated from documentation-only possibilities; logs alone do not prove permission behavior. If client access unavailable, owner must supply action evidence or leave test claim pending.
- Contributors: actual plugin researcher/writer, server tester, owner reviewer; names and plugin choice TBD. No maintainer implied as contributor.
- Related: G-MC-01; topic fallback. Optional Discord after related reading, request versions/redacted logs only, no secrets.

## G-CR-01 — Record Your First Gaming Video in OBS, Then Prepare a Stream

- Path: `/guides/creator/obs-first-gaming-recording-stream`.
- Audience/problem: beginner PC creator with uncertain hardware/upload capacity; needs usable capture/audio without blindly copying encoder settings.
- Scope/outcome: local recording first, optional stream preparation; real live broadcast is not required or authorized by this brief. No universal bitrate/FPS, growth or quality guarantee.
- Outline: (1) goal and hardware/storage checklist; (2) official download and configuration wizard; (3) scene/game or window capture; (4) microphone/desktop audio and headphone checks; (5) contextual resolution/encoder settings; (6) short local recording and playback; (7) black screen, clipping and dropped/encoding frames; (8) optional platform connection checklist and private test requirements; (9) handoff to edit/upload guide.
- Sources: [OBS Knowledge Base](https://obsproject.com/kb/) quick start, sources, recording and troubleshooting; [YouTube Help](https://support.google.com/youtube/) current encoder/live eligibility guidance if YouTube branch chosen. Exact help pages, hardware, OBS version and intended streaming platform TBD.
- Evidence: available OBS-compatible PC + actual game/window + microphone; record OS/GPU/encoder/OBS settings and clip; watch/listen to playback for video, sync and audio; log observed dropped/encoding frames only. Screenshots: scene/source stack, audio meter and relevant settings, redacted stats. Stream key/account tokens must never appear. Local OBS simulation does not prove real broadcast quality.
- Acceptance: demonstrate local recording on actual setup, or request owner clip/screenshots. Live/private platform test remains separately authorized and pending; document stream branch rather than claim tested.
- Contributors: named operator/tester with hardware, actual writer and owner reviewer; all TBD. Codex can prepare instructions, cannot claim physical mic listening/testing without evidence.
- Related: G-CR-02; populated Creator index fallback; optional creator-feedback Discord link after reading, with no guaranteed feedback service.

## G-CR-02 — Make and Publish Your First Gaming YouTube Video

- Path: `/guides/creator/first-gaming-youtube-video-thumbnail`.
- Audience/problem: new gaming creator with a recording but no simple edit, thumbnail or upload checklist.
- Scope/outcome: one purposeful video plan, simple edit/export, legible original thumbnail and upload readiness. Actual external upload/publication requires its own authorization; C3 can stop at reviewed local export and documented upload steps.
- Outline: (1) audience and one-video promise; (2) capture usable original footage; (3) choose editor for available device; (4) trim structure, intelligible audio and optional captions; (5) export and play file; (6) thumbnail concept, readable text and honest representation; (7) title/description, audience/copyright checks; (8) upload visibility and final playback checklist; (9) next useful guide. No invented views/CTR/monetization eligibility.
- Sources: [YouTube Help](https://support.google.com/youtube/) exact current upload, thumbnail, audience-setting and copyright guidance; chosen editor's official manual/export documentation. Editor, device, exact upload/thumbnail limits TBD until research; do not select paid tools by assumption.
- Evidence: owned clip and consent/rights record; actual editor version and export settings, playback of final local file, original thumbnail checked at small size. Screenshots: edit timeline, export settings, thumbnail small preview. Studio upload screen only if owner separately permits account work and supplies safe evidence. Synthetic title example must be labelled example.
- Acceptance: local edit/export proof is distinct from a completed YouTube upload; do not report an unpublished video as published. Owner supplies unavailable editing/device evidence or article explicitly limits tested scope.
- Contributors: real footage owner/editor/tester, writer and owner reviewer; names, asset rights and editor choice TBD.
- Related: G-CR-01; Creator index fallback. Optional relevant community feedback link; no request to post externally during this work.

## G-ES-01 — Enter Your First Amateur Esports Tournament

- Path: `/guides/esports/amateur-tournament-entry-checklist`.
- Audience/problem: India-first beginner player/team confused by eligibility, roster, check-in and match rules; global readers get region-dependent caveats.
- Scope/outcome: reusable checklist demonstrated against one real organizer's current rulebook. No tournament recommendation, entry guarantee, legal advice, prize claim or fabricated open event.
- Outline: (1) choose game/region and official organizer; (2) age/residency/account/rank/device eligibility; (3) team roles/substitutes and roster lock; (4) registration/check-in times with timezone; (5) match format, anti-cheat and conduct; (6) technical preparation and evidence; (7) dispute/contact process; (8) go/no-go checklist; (9) practice guide. Fees/prizes only if relevant and directly verified; do not collect identity documents.
- Sources: selected organizer's official rulebook/registration/event update pages; publisher competition policy where applicable. Research entry points [Riot competitive operations](https://competitiveops.riotgames.com/en-US/VALORANT) and [KRAFTON India esports](https://krafton.in/esports/). Actual game/event/rulebook revision TBD; no claim these entry points are an open amateur event.
- Evidence: map checklist to exact rule sections with access date; independently recheck deadline timezone conversion to IST; owner/player walkthrough using redacted fields. Screenshots: permitted official eligibility/check-in sections, original blank checklist. No real registration/payment or tournament participation needed. Rules review is document evidence, not played-match testing.
- Acceptance: identify conflicting/outdated rule versions and ask organizer/owner instead of guessing; expiry-sensitive example recheck before release. If no suitable current event, keep event-specific section pending or clearly use a dated historical example with owner agreement.
- Contributors: actual researcher, real player/captain only if walkthrough occurred, owner reviewer; identity/game/event selection TBD. No invented competitive credentials.
- Related: G-ES-02 first; existing `/blog/india-mobile-esports-and-the-pc-gap` as contextual reading; optional community teammates link without claiming INFIRALS recruitment/events are live.

## G-ES-02 — Build a Beginner Team Practice Routine

- Path: `/guides/esports/beginner-team-practice-routine`.
- Audience/problem: casual team has limited shared time and unfocused sessions; wants a manageable practice-and-review plan.
- Scope/outcome: adaptable example routine for one selected game, labelled sample rather than proven performance system. No guaranteed rank/win-rate improvement or assumption that all games use the same drills.
- Outline: (1) agree goals/availability and game; (2) roles and one focus per session; (3) warm-up and focused drill; (4) practice match/scrim only when available; (5) short replay review with one action; (6) communication/stop-break boundaries; (7) simple session log and next-week adaptation; (8) tournament readiness. Schedule uses explicit illustrative durations, not an invented tested result.
- Sources: selected game's official training/custom-match/replay documentation and relevant official competition rules. [VALORANT official site](https://playvalorant.com/) or chosen game's publisher support are starting points, game TBD. Specialist coaching claims require attributable original source and clear limits; general advice labelled editorial suggestion.
- Evidence: feasibility walkthrough with actual willing team if available; record game/build, participants' consent, session length and observed obstacles. Screenshots: original session sheet and permitted redacted replay/example. Sample sheet marked illustrative; no fake completed sessions, scores, quotations or player feedback.
- Acceptance: owner confirms game/team availability. Without pilot, publish only after owner approves a documentation-based suggested routine with explicit untested status; do not imply competitive effectiveness. Private comms/handles omitted without consent.
- Contributors: actual writer/researcher and owner reviewer; named facilitator/players credited only with real contribution and consent, all TBD.
- Related: G-ES-01; legacy esports education Blog article `/blog/esports-belongs-in-the-school-conversation` where useful; optional community practice-group link without promising team placement.

## Shared handoff

Use repository `discordUrl` from `src/content/site.ts` (currently `https://discord.gg/J2ZNqmz6Wa`) only if relevant; invite/channel relevance and availability are unverified in C0. Confirm before publication. Related reading always first; hide unapproved/unpublished related targets. No placeholder support channels or channel-specific invite invented.

Suggested C3 pilots: G-MC-01 and G-CR-01, subject to available hardware/owner evidence. Measure actual research/test/write/review time before forecasting six-guide completion. Owner + Codex 5–10 hours/week includes review, evidence and corrections; no calendar commitment or weekly six-guide quota. Plugin lag/crossplay and deeper editing remain follow-up opportunities, not extra C0/C3 articles.
