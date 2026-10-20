# C1 compact request card and listing redesign

Minecraft design below is superseded by the [focused topic refinement](C1-MINECRAFT-TOPIC-DELIVERY.md): compact header and first/next-guide hierarchy, without filters or extra closing section. Request form remains as described here. News is superseded by the [broader editorial desk](C1-NEWS-DESK-DELIVERY.md).

19 October 2026. Owner ne request form compact karne aur Minecraft/News listings ko Guides home family mein redesign karne ko kaha. Scope C1 local design only; previous design-only email clarification retained.

## Preview routes

- Guides home/request card: http://localhost:3001/dev/content-c1/guides
- Minecraft topic: http://localhost:3001/dev/content-c1/minecraft
- News listing: http://localhost:3001/dev/content-c1/news

Guide Article `/guide` aur Roundup Article `/roundup` layouts/source is refinement mein untouched hain.

## Compact request card

Old narrow form and separate tall side introduction replaced by compact heading/context above a full-width form card. Card ke left column mein read-only account-email placeholder aur four topic buttons hain; right mein requested-guide title aur description. Vertical divider separates the columns. Topic buttons expose pressed state and one selected value; same local email preview updates from the selection.

Description reduced from five to three rows (CSS minimum 145px to 116px). No fixed total height or clipped fields imposed. Actions, privacy/development note and email-preview disclosure are centered below the columns. Proposed `ideas@infirals.in` information moved into the heading context, outside the form columns. Below 700px columns stack and divider becomes horizontal; small-screen actions stay centered. Actual rendered height/overflow remains unverified.

Send remains disabled. No auth integration, backend/DB, endpoint, sending or mailbox changes. Existing account sign-in destination and sandboxed local email preview retained; member identity is still placeholder data.

## Minecraft listing

- Guides-home Nunito typography, warm butter hero/library, forest-green actions, pastel/white guide cards and curved ending reused.
- Hero pairs the topic introduction with existing original, development-gated artwork and overlapping server/plugin notes. Existing desktop/mobile image exports reused; no generation or new external media.
- Same local `GuidesLibrary` now accepts Minecraft-only scope. Search, availability, sort, reset and six-card pagination stay inside that topic. Exactly two actual C0 Minecraft briefs, one outline preview. No unrelated Creator/Esports results after reset.
- Two-column desktop cards, single column below 500px. Long titles wrap. Library and outline actions work; closing links back to all guide briefs.

## News listing

- Same type/spacing/pastel card family with orange-red news actions, original code-native newspaper/calendar composition and a rounded white roundup-preview card.
- One existing illustrative roundup layout only; no fake extra stories, editions, dates, contributors, event results or watch links.
- Edition archive is visibly empty (zero published C1 editions), with the distinction between preview and publication. No fake archive navigation or filters.
- Main roundup link opens existing local `/roundup`. Guide-reading destination available at the end. Desktop feature/archive columns stack below 700px; media/copy stacks below 500px.

Five existing preview URLs, noindex/dev/loopback guards and bottom-left C1 controls retained. Shared root SiteFooter remains the only footer. Existing page-specific navbar colour treatment reused via scoped Guides-home root; shared header source, homepage, Realms and Blog source untouched. Original old prototype CSS/evidence/recovery assets preserved.

## Writing and implementation

Humanizer process applied to new listing/form prose: labels name the topic/action, descriptions explain actual scope, pending/unpublished status remains explicit. No research skill used or article writing started. No public content registry, Discover integration, production route, CMS, tracking, persistence or C2 foundation.

Files: `content-listings.tsx` and scoped `content-listings.module.css` own the two new listing designs. `content-prototype.tsx` selects them in the existing full-width preview shell. `guides-library.tsx` gains topic scoping; `guide-request-preview.tsx`/`guides-home.module.css` own compact form and topic buttons. Approved article renderers unchanged.

## Verification

- Typecheck and focused ESLint passed.
- Full lint: zero errors, same unrelated unused `source` warning at `scripts/import-profile-game-catalog.mjs:35`.
- `node --test tests/guide-library.test.mjs tests/guide-request-email.test.mjs tests/content-c1-isolation.test.mjs tests/navbar-panel-tone.test.mjs`: **36/36 passed**. Three additional tests cover Minecraft scope/reset/availability, exclusive topic-button selection/email mirroring, and editable request fields while sending stays disconnected. Small hook host is event-wiring proof, not a browser-rendered pass.
- Final isolated webpack production build passed, 42 static pages; `.next-profile-p4` output leaves active dev output intact.
- All five local C1 routes returned HTTP 200 with noindex. Guides response has topic buttons/no request dropdown/three-row description. Minecraft response has topic search, original artwork and no OBS guide card. News response has redesigned edition/archive and actual local roundup link. This is HTTP/source evidence, not visual proof.
- [Selected contrast pairs](evidence/c1/listings-compact-form-contrast.json): 13 solid text/surface pairs, minimum 4.731:1. Not a full composited/disabled-state accessibility audit.
- Current browser call: **Local browser use is disabled in Work settings**. Fresh desktop/mobile screenshots, actual viewport overflow/cropping, keyboard focus, dropdown interactions, reduced-motion rendering and final visual fidelity remain **pending**. No new custom animation loops added.

Implementation and code checks complete; owner visual review pending. Previous Guide/Roundup layout approvals retained. No C2, backend/DB, auth changes, email sending, mailbox/provider configuration, automation, commit, push, deployment, posting or cleanup/reset.
