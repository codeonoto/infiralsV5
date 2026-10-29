# Article Room persistence

Oracle PostgreSQL stores drafts, published snapshots, topics, authors and the revision audit in the private `article_room` schema. `ARTICLE_DATABASE_URL` uses the existing trusted Studio adapter connection. The schema is not exposed through PostgREST. RLS restricts writes to verified article editors; API authentication, origin checks and revision checks remain mandatory.

Save and Publish are separate actions. Saving never changes the published snapshot. Existing published URLs remain stable. Private Supabase Storage bucket `article-media` holds immutable SHA-256-named images, limited to 15 MiB and validated image formats. `/article-media/[asset]` serves published references publicly; draft-only images require an authenticated editor. Service credentials remain server-side.

Local development with `INFIRALS_LOCAL_BACKEND=oracle` fetches credentials through the existing private SSH identity and uses the shared Oracle database and Storage. Local Save, Delete and Publish therefore change real shared data. Without `ARTICLE_DATABASE_URL`, the disk backend remains available for isolated development and tests using `ARTICLE_WORKSPACE_DIRECTORY` or `.local/article-room`.

## Legacy migration, 29 October 2026

`scripts/articles/migrate-legacy.mjs` created the reviewed bundle under `output/qa/article-room/legacy-db-migration-20261029`. `scripts/hosting/oracle-article-storage-setup.py` applied the additive schema and imported 20 draft records with 19 published snapshots and one draft-only article. Two pending edits remain unpublished. All 50 unique referenced images were copied without changing their bytes. Original public URLs, publication timestamps, rich content and source links are retained in native snapshots alongside the editable model.

The seed refuses to overwrite an already-used database with a different fingerprint. It configures the runtime connection and private bucket without deploying or restarting the website.

## Recovery and release

The encrypted Supabase backup includes a full database dump, article schema fingerprints, Storage files and the root-only production runtime configuration. Pre- and post-migration encrypted snapshots were downloaded and authenticated locally. A network-isolated temporary PostgreSQL restore also matched the row counts and fingerprints of all three Article Room tables. This checks article recovery; it is separate from a complete infrastructure recovery rehearsal.

Before promoting the website candidate, verify authenticated Save/reload, anonymous workspace denial, public article/listing/share responses, and draft image privacy on that candidate. Preserve Save/Publish separation during release checks. Keep the reviewed migration bundle and root-only configuration rollback copy. No website deployment is performed by the migration scripts.

Published metadata includes production canonical URLs, original publication timestamps, Article and Breadcrumb structured data, Open Graph/Twitter cards and unique sitemap entries. Drafts are excluded from discovery. Structured data eligibility does not guarantee search rankings or rich results.
