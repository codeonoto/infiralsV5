# Visitor action and card-edge follow-up

15 October 2026. The owner requested fixing the clipped bottom edge, replacing Private preview with Visitor, removing the draft-preview popup and correcting the cart/bell circles.

- The real editor's Visitor link opens the actual saved `/u/<username>` page in a new tab. Unsaved input stays in the editor and is excluded from the visitor page. A profile still needs its first successful Save to have a public page.
- Removed the draft-preview dialog, state and editor request. The backend preview boundary remains for service validation, and the separate revision-conflict review remains available.
- Added bottom padding beneath the action row and room for lower-card shadows. Detail overflow stays within its card. Mobile confirmation sizing accommodates the wrapped text.
- Cart and bell now have equal width and height: 40px desktop, 36px mobile/touch, with circular borders. Coin sizing remains separate.

Validation: four isolated authenticated browser groups and 27 API/service groups passed. The browser checks verify the actual Visitor page, no editor-preview modal, retained unsaved input, saved-data privacy, lower-button clearance, circular button geometry and no outer overflow at 1920×1080, 1440×900, 900×650, 390×844 and 320×740. Isolated production build and TypeScript passed. Lint has zero errors and one existing game-catalog import warning.

[Verification record](evidence/visitor-actions-verification-20261015.json).

No database migration, GitHub push or deployment was performed for this follow-up.

## Navbar and toast follow-up

The visitor navbar now paints the saved profile's cream/yellow gradient (or its saved custom theme), preserving its background surface. Share and friendship action results use the existing `profileToast` component instead of inline status copy beneath the identity. Download's unavailable feedback also uses that toast. Clipboard failure still exposes a selectable fallback link. A pre-existing relationship-service error remains visible as a page state.

Read-only checks on the actual public visitor route passed at 1440×900 and 390×844: gradient, shared success toast, no inline action status and no horizontal overflow. Download toast also passed. [Evidence](evidence/visitor-feedback-20261015.json). No member/database mutation, push or deployment.

![Desktop controls](evidence/profile-visitor-actions-1920.png)

![Mobile controls](evidence/profile-visitor-actions-320.png)
