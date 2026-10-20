# C1 guide-request design and writing update

Latest form layout refinement: [compact card and listing delivery](C1-LISTINGS-REFINEMENT-DELIVERY.md). Topic uses buttons now; account email/topic left, message right, centered actions below. Earlier 33-test record below remains historical.

19 October 2026. Owner ne clarify kiya: **abhi design + email template only; backend/DB later**. C1 scope retained; C2 start nahi hua.

## Guides home changes

- Reset filters ab filter card ke andar Topic row ke far right par hai. Narrow screens par row wrap ho sakti hai; reset same card mein rehta hai.
- Requested development paragraph removed. C1 overlay, card brief/planned labels aur article testing disclosures retained.
- Search input ka extra inner focus border/shadow removed. Pointer focus stays quiet; keyboard entry retains the outer green focus outline. Rendered browser behavior pending.
- Availability, sorting aur request-topic dropdowns installed Radix Select se theme kiye: white/cream popup, green selection/check, rounded surfaces and 44px options. Radix handles focus, arrows/typeahead, selection, Escape and outside dismissal; actual keyboard/browser verification pending.
- Static topic-path section replaced with request form: account email placeholder, topic, requested-guide title and description. Account email read-only/disabled, send disabled, actual existing `/auth` sign-in link available. This is design behavior, not a registered-user enforcement implementation.
- Local fields update a sandboxed email preview inside “Preview the team's email”. No form submission, mailto bypass, fetch, database or persistence. Nothing is sent.

## Proposed inbox

`ideas@infirals.in` proposed hai: guide requests aur website ke doosre sections ki suggestions ek inbox mein collect karne ke liye. Mailbox/alias configured ya verified nahi hai. Final inbox naming/routing owner review pending; Help/Auth/Official addresses ko repurpose nahi kiya.

## Email design

[Standalone email preview](previews/guide-request-email.html) uses placeholders only. No fabricated member identity/profile/event. Live local form edits title/topic/description in its embedded preview; member name/account email/public username link remain placeholders until future integration.

Renderer `src/components/dev/content-c1/guide-request-email.ts` uses existing `workers/email/brand-email.mjs`: shared original logo/header and dark footer preserved, content surface adjusted to warm white with green labels and message surface. Inline CSS and presentation tables; no email scripts or clipboard controls. Source renderer stays in dev scope, not the production sender.

Email fields: member name, account email, public profile link, topic, requested title and description. A supplied safe username can render `https://infirals.in/u/{username}`; the design sample uses `infirals.in/u/[username]` as plain placeholder text. All inserted text escaped; no arbitrary profile URL accepted. Recipient is a proposed inbox shown in preview, not a configured sending target.

Future real flow must derive name/email/profile identity from the authenticated member on the server; the client must not choose someone else's identity. That requirement is recorded only. No auth gate, endpoint, DB/outbox, sender, provider, recipient routing or delivery has been implemented/tested.

## Humanizer writing pass

[Humanizer](https://github.com/blader/humanizer) and [Research Paper Writing](https://github.com/Master-cai/Research-Paper-Writing-Skills) imported with installed skill-installer helper into the local Codex skills directory. No repository scripts executed. Research skill inspected for package identity only; not applied. Both available in the skill catalog from the next turn.

[AGENTS.md](../../AGENTS.md) now mandates Humanizer for current/future website-facing copy, including emails. Technical/factual boundaries, original names, source URLs, code, planned/development labels and necessary disclosures take precedence. This adds a repo writing rule, not a memory update or permission for unrelated page changes.

Applied full mark/rewrite/claim-check process to current C1 website prose: Guides home/library/brief summaries, Minecraft listing, Guide Article, News listing, Roundup Article and request/email copy. Generic slogans, dramatic fragments, repeated drafting language and vague chapter metaphors were the main edits. Examples:

- “Big ideas. One chapter at a time.” became “Find a guide for your next project.”
- “One chapter in a bigger journey” became “Where this guide fits”.
- “The bigger picture” became “What the result means”.

Second pass checked factual claims and remaining filler. Six C0 briefs, complete nine-section guide outline, pending evidence/version/byline fields, code examples, source links, existing routes and original artwork retained. No finished-article/research/testing/publication claims added. Article layouts/typography/approved artwork preserved; latest copy awaits owner review. Existing shared website/footer/email brand copy outside C1 was not rewritten.

## Verification

- Typecheck and focused ESLint passed. Full lint: zero errors; existing unrelated unused `source` warning in `scripts/import-profile-game-catalog.mjs:35`.
- 33/33 tests passed: nine library model/event tests, three email rendering tests, 19 C1 isolation tests and two existing navbar panel-tone tests. Includes escaping, profile-link rejection and explicit design-only email status. Hook host tests do not prove rendered UI behavior.
- Final isolated webpack build passed, 42 static pages. Uses `.next-profile-p4`, preserving the port 3001 development output.
- All five local C1 views returned HTTP 200 with noindex headers. Guides response contains request form/proposed inbox/email preview; removed static paths and requested paragraph absent. HTTP is not visual/browser proof.
- 27 selected solid text/surface contrast pairs, minimum 4.676:1. Does not cover every composited/disabled state or replace a rendered accessibility audit.
- Current browser attempt: **Local browser use is disabled in Work settings**. No fresh desktop/mobile screenshots, visual fidelity, actual dropdown keyboard/focus behavior or responsive-overflow pass claimed. Mail-client rendering/deliverability also unverified; this is a local HTML design.

Implementation/code checks complete; owner visual/copy/inbox-name review pending. C2, backend, DB, auth changes, sending, mailbox setup, automation, commit, push, deployment and external posting not performed. Dirty/recovery work preserved; no cleanup/reset.
