# Two-tab profile draft recovery

The reported toast was an optimistic concurrency conflict: another tab had saved a newer profile revision. The old flow preserved the draft but only offered reviewing or discarding it.

Profile identity, character, music and automatic profile saves now open a review dialog after a revision conflict. The latest owner snapshot is fetched with account binding. A three-way merge compares the request's original saved profile, the current local draft, and the latest saved profile. Different fields combine; fields changed differently in both tabs require choosing This tab or Latest saved. Profile photo selections remain atomic, connections merge by provider, and refreshed provider counts are not treated as local changes.

Combine changes updates the draft and its saved baseline. Manual sections still require their Save button; automatic sections resume their existing save behavior. Other resources retain their own revisions when they have local drafts. Closing review retains the draft and pauses automatic retries until the user edits or reviews again. Another concurrent Save still produces a revision conflict; no server concurrency check is bypassed. Unknown outcomes still retain the original request key for replay. No private drafts are written to browser storage.

Verification:

- 8 merge tests plus 7 existing Save scope tests passed.
- Disposable local Auth/API/database flow passed: newer tab saves, stale Save returns 409, independent fields merge, combined Save preserves both edits, and another stale Save is rejected again.
- TypeScript, focused ESLint and production webpack build passed through the service harness.
- Browser control was disabled in Work settings during the preceding checks. Dialog rendering, touch and keyboard behavior have not been browser-verified.
- No connected database migration, website deployment, commit or push is part of this client recovery change.
