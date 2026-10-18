# INFIRALS auth and member-services diagrams

Created 12 October 2026 from the owner's three visual references: pastel shapes, rounded branching connectors, icons/logos and a phased product roadmap. This is a planning/design artifact. It does not deploy the website, create application tables or implement future services.

Figma file: [INFIRALS Auth & Member Services UML](https://www.figma.com/design/FNNVJOXz4wfQz8Z5a7ijjV/INFIRALS-Auth-Member-Services-UML)

The installed Windows desktop app and the same file open in that app were verified. The Figma browser account menu identifies the requested Google account. No passwords, codes, provider secrets or real member records appear in these diagrams.

## Contents

1. Authentication activity: Google/Discord, username/email, password/code, callback failures, session and profile gates.
2. Signup/onboarding activity: email verification, social onboarding, required username/terms, optional marketing and duplicate-handle rejection.
3. Recovery/session state machine: verified recovery session, password update, invalid codes, refresh and local sign-out.
4. Email-code sequence: member, Next.js, Supabase, Resend and inbox; valid and invalid-code alternatives.
5. Use cases: current account actions and future community/game services with actors.
6. Class/domain view: current AuthUser/private profile and proposed public profile, connections, friendship, game session and coin ledger.
7. Components/deployment view: browser, Vercel/Next.js, Supabase, Postgres, Resend and Turnstile roles.
8. Future activity/rewards: profile, friends, games, missions/referrals/free spin, validation, XP, coins and cosmetics.
9. Delivery roadmap: alignment, account verification, community, games and expansion. This is a roadmap, not a formal UML diagram type.

The set uses readable UML views, rather than attempting to depict every possible UML diagram type. Some deployment roles are combined in the component view; this is not a physical infrastructure inventory.

## Editing and navigation

Nine named diagram groups are inside the imported Figma frame. Select a group in Layers and use Shift+2 to zoom to that selection. Labels are imported as text layers; shapes, icons and connector paths are vector layers. The diagrams are not a single flattened screenshot. Connector paths are drawn vectors rather than FigJam's automatically attached connectors; moving a node may require adjusting its path.

The standalone numbered SVGs are the recoverable source exports. `INFIRALS-UML-ATLAS.svg` contains the full nine-panel composition. Duplicate PNG previews, screenshots and the ZIP export were removed during the 12 October cleanup; the editable Figma file and SVG sources remain. Previews can be rendered again from these sources.

## Status language

- **LOCAL CODE / VERIFY E2E**: implementation is present in local source; authenticated provider/password/recovery verification and public rollout remain separate.
- **MIXED / LABELLED**: current and conceptual future capabilities share the view and are explicitly distinguished.
- **TO DEVELOP**: proposed member services, not implemented or deployed.
- Owner-only `account_profiles` exists according to the current setup record. The future public-profile/classes diagram is conceptual, not a migration proposal or an exposed public schema.
- Username resolution requires the server-only secret to be configured. The diagrams make this a conditional path and recommend email login until then.
- Signup normally requires email verification under current configuration. If Supabase returns an active signup session, the current source can skip the code-entry step and continue to setup.
- Marketing consent is not synchronized into the existing Notify Me list.
- Account linking is distinct from merging auth accounts; game-platform access is conditional on official permission. Purchases, rewards and legal/provider requirements are proposals, not approvals.

## Current source checked

`docs/accounts/IMPLEMENTATION.md`, `PROFILE-SETUP.md`, `SETUP-STATUS.md`, `docs/architecture/data-map.md`; `auth-form.tsx`, `/auth/email`, `/auth/callback`, `/account`, `/account/profile`, `resolve-identifier.ts`, `src/proxy.ts`, `sign-out.tsx` and the profile migration. The diagrams do not independently re-verify live dashboard settings or successful real-user sign-in.

## Artwork

INFIRALS mark: supplied `public/brand/infirals-mark.svg`. Functional icons: Phosphor. Google, Discord, Cloudflare, Steam and Xbox logos: installed Font Awesome brand artwork. Supabase and Resend: existing approved diagram assets from `docs/accounts/drawio-assets`. Logo use identifies services; it does not imply partnership.
