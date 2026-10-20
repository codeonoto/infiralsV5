# Content expansion requirements

Owner Q&A, 18 October 2026. This record captures decisions before phase planning. It supersedes the initial [planning proposal](../CONTENT-ARCHITECTURE-PLAN-20261018.md) and workbook suggestions wherever they differ. No content implementation or release starts from this document alone.

## Confirmed by the owner

| Decision | Answer |
| --- | --- |
| Article language | English. Planning/discussion in Hinglish. |
| Audience | India-first beginners, with global readers also welcome. |
| Launch topics | Minecraft, gaming creators and esports. |
| Available team/time | Owner + Codex, approximately 5–10 hours per week. |
| Initial formats | Useful guides first and selected verified news. Resources/tools later. |
| Author credit | Actual contributor name per article. Do not invent writers, reviewers or credentials. |
| Access | Public and free. Login optional. Reading must not require an account. |
| Content workflow | Owner gives brief; Codex prepares content files. Team editing/admin workflow is future scope, not the current build. |
| Minecraft focus | Server/SMP setup, plugins, lag and crossplay. |
| Creator focus | OBS, YouTube setup, thumbnails and basic editing. |
| Esports interests | Multiple games, tournaments and regular results. |
| Esports operating boundary | Selected major India/global events and a weekly results roundup, rather than blanket daily results coverage. |
| Roundup edition window | Owner selected Sunday editions covering Monday–Sunday. Actual coverage dates and facts-as-of cutoff/timezone must be stated per edition; Sunday publication does not imply later Sunday events are already verified. This preference does not create an automation. |
| Guide approval | Owner reviews/approves guides. |
| News approval | Owner delegates verified news publication to Codex in the future agreed workflow. This does not start an automation or authorize a release during cleanup/Q&A. |
| Navigation placement | Separate Guides and News links inside the existing Discover menu. Keep existing blog article URLs reachable. |
| News coverage clarification, 19 October 2026 | News can include Minecraft/game updates, creator-platform changes and selected esports reporting. The esports weekly roundup is one format, not the whole News desk. Current C1 shows coverage scope without fabricated stories; production desk/content implementation remains later. |
| News sourcing | Both owner-supplied briefs/sources and on-demand Codex research when requested. No scheduled automation requested. |
| Website design | Owner approved the supplied cheerful pastel reference: blue-grey background, rounded white surfaces, sky blue/mint/butter yellow/blush/peach accents, charcoal text and soft shadows. Applies to new Guides/News pages. Existing homepage/navbar treatments remain. |
| First content batch | Six guides: two Minecraft, two Creator, two Esports, plus the first useful verified news/results roundup. Batch scope, not a weekly deadline. |
| Reader next step | Related guide first. Relevant Discord/community link where it helps the reader. |
| Testing/screenshot approach | Owner delegated the choice. Codex should test feasible workflows and record actual results; request owner evidence for unavailable setups. Official documentation supports remaining claims. Never call an untested workflow tested. |

## Design reference received

The supplied [pastel editorial reference](references/pastel-editorial-reference.jpg) is now preserved with this plan. It establishes the cheerful background, palette and card treatment, not the source brand, copy or exact application layout. Use original INFIRALS content and assets. The reference-specific surface/colors/shadows override conflicting generic page defaults for these new routes; retain compatible About typography, accessibility and shared components. Article reading areas stay predominantly white.

The user has authorized writing the phase plan. See [implementation phases](PHASES.md). Implementation and release have not started.

## Proposed route interpretation

- Existing Discover dropdown gets separate `/guides` and `/news` links.
- `/guides/minecraft`, `/guides/creator` and `/guides/esports` serve useful populated topic listings.
- Individual guides use one approved stable topic/subtopic path. News/results use `/news/{desk}/{story-slug}` after the route blueprint is reviewed.
- The earlier standalone `/discover` landing page proposal is not required by the confirmed menu choice.
- Existing `/blog` and `/blog/{slug}` destinations remain reachable. No automatic migration, duplicate copy or blanket redirect.
- No resources, tools, reviews, comparison, glossary or submission backend in the first release.

## Suggested first briefs for review

These are planning candidates, not completed or approved articles:

| Topic | Brief 1 | Brief 2 |
| --- | --- | --- |
| Minecraft | Set up a Java SMP server | Install and troubleshoot Paper plugins |
| Creators | Set up OBS for a beginner gaming recording/stream | Plan and publish a first gaming YouTube video, with thumbnail basics |
| Esports | Enter an amateur tournament: rules, eligibility and preparation | Build a beginner team practice routine across relevant games |

Specific software/game versions, event selection, bylines, testing setup and story dates are supplied and verified per brief. They are not invented in advance. The first roundup covers actual selected major India/global events with official results; skip it if there is no useful verified material.

## Planning implications

- Keep the initial system compatible with a later team workflow, without building a team CMS now.
- News is selective and source-verified; no daily story quota or 24/7 promise.
- A weekly roundup is published when there is relevant verified material. No invented results or placeholder event stories.
- Contributor identity and final attribution must be supplied for publishable work. AI assistance must not be described as nonexistent first-hand testing.
- Guide testing/evidence and review time count within the 5–10-hour weekly budget. The earlier workbook's 20-hour example is not this owner's capacity.
- Follow the new [content implementation phases](PHASES.md). Creating the plan does not start the first implementation phase.
