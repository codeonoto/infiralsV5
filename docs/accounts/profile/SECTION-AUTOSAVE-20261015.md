# Profile details Save and automatic customization

Owner request, 15 October 2026: only the Profile details card requires Save profile/Cancel. Character, links, music, gradient/theme and favourite slots save automatically. Remove Confirm changes, move Visitor to the title row, and expand favourite editing into the available right-column space.

## Implemented

The persistent owner dashboard debounces customization changes for 700ms and saves them through the existing authenticated, revision-checked profile PATCH/RPC. It composes the request with the last **saved** identity, never the unsaved identity input. Successful customization saves update the saved snapshot while retaining unsaved identity and any more recent customization input. Requests remain serialized with other profile/library/preferences operations.

Profile Save now composes the current identity with the last saved customization. Cancel restores identity only. Avatar editing is part of identity; custom character upload stays on the automatic customization path. First-time members must save required Profile details once before customization can persist. Their choices remain in the draft, an info toast explains this prerequisite, and automatic saving follows the successful first Profile Save.

An incomplete Spotify URL remains editable and is not persisted. It does not prevent other valid customization from saving. Received failures preserve the draft and show error/retry controls; changed input or Retry customization save retries received failures. Unknown outcomes retain the exact request for idempotent Retry same request. Revision conflicts retain the draft and offer review/reload rather than silently overwriting another tab.

Shared success/info/error toasts report confirmed saves, validation/prerequisites and failures. Connection submission requests saving through this automatic boundary; it no longer claims success before the backend confirms.

Save profile and Cancel are centered at the bottom of the Profile card. Visitor opens the saved public page in a separate tab from the far-right title-row control. Its border, surface and shape match the character controls. Confirm changes is removed. Edit fav games spans the lower right area with larger six-slot editing in a 3×2 arrangement. Mobile retains content tabs and contained card scrolling.

No schema migration, RLS change, provider configuration, website deployment or GitHub push is required. The working 3001 site uses its existing connected database boundary. Genuine owner data is not changed for automated verification.

## Verification

Run `node scripts/run-profile-p2-services.mjs --p4-autosave` to create disposable real Auth/PostgreSQL/PostgREST/private Storage services and exercise the current saving split. Evidence: [section autosave](evidence/profile-section-autosave-20261015.json). API regressions run through the same service harness. Failure interception and response-loss tests are labelled injections around actual database requests.

Historical full-editor tests describing atomic identity/customization Save or a Confirm changes card are superseded by this focused saving-contract matrix; this change is not a claim of rerunning the full P6/P7 release gate.

Final local verification passed on 15 October 2026: all 11 editor checks above, the harness's P3 API service regressions, TypeScript and production build. ESLint completed with no errors and one existing unused-variable warning in the catalog import script. Layout screenshots cover 1920, 900, 390 and 320px widths.

![Updated editor](evidence/profile-section-autosave-1920.png)

![Mobile editor](evidence/profile-section-autosave-320.png)
