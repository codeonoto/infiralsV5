# Current project documentation

Use these current guides before starting the next phase:

- [Default page design](design-defaults.md), together with root `AGENTS.md` and `DESIGN.md`.
- [Current account implementation](accounts/IMPLEMENTATION.md), [profile setup](accounts/PROFILE-SETUP.md) and [provider setup records](accounts/SETUP-STATUS.md).
- [Current auth visual reference](accounts/auth-reference.md).
- [Whole-site data map](architecture/data-map.md) and [detailed account permissions](accounts/AUTH-DATA-MAP.md).
- [Future member-services proposal](accounts/POST-LOGIN-SERVICES.md).
- [Profile-first implementation phases](accounts/profile/README.md), with [editor experience](accounts/profile/UX-SPEC.md), [backend contract](accounts/profile/BACKEND-CONTRACT.md) and [Codex handoff](accounts/profile/CODEX-HANDOFF.md).
- [Figma diagrams and editable SVG sources](accounts/figma-uml/README.md).
- [Approved account email templates](accounts/emails/README.md) and [launch notifications](launch/README.md).
- [Realms design](realms/DESIGN.md), with that route's `AGENTS.md` and its referenced content plans.

## Cleanup on 12 October 2026

Removed 158 completed-work files, totalling 15,870,430 bytes: temporary screenshots and rollback outputs, superseded account design trials, old diagram previews/exports, obsolete company-page plans, and four unused served account illustrations. An archive outside the project was checked against every removed file's SHA-256 before deletion.

Current Figma and Excalidraw source diagrams, email templates, auth/setup records, protected registration checkpoint, active served illustrations and their source/edit history remain. Earlier proof images cited in historical notes are recovery-archive material rather than current project files. Application source, secrets, database migrations, tests, dependencies and deployment configuration were not changed by this cleanup.

Validation: lint, TypeScript and production build passed. The build required authorized mapped-drive access after a sandbox path-resolution failure. Reference scan found no removed public image paths used by runtime source. This is a project-file cleanup, not cleanup of live databases, provider accounts or deployments.
