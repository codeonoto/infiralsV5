import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { emptyCompetition } from "../src/lib/esports/automation-model.mjs";
import { EventPublicationRepository } from "../src/lib/esports/event-publication-repository.mjs";

const assetName = `${createHash("sha256").update("banner-bytes").digest("hex")}.webp`;
process.env.ESPORTS_STUDIO_ENABLED = "true";
const mocks = globalThis.__cleanupIndexingMocks = {
  published: true,
  assetName,
  assetBody: Buffer.from("banner-bytes"),
  legacyCalled: false,
  sharedEvents: [{ id: "shared-one", game: "bgmi", name: "Shared One", status: "completed", published: true, revision: 2 }],
  publishedRows: [{
    id: "pmgc-test",
    game: "pubgm",
    publishedAt: "2026-12-10T00:00:00Z",
    canonicalPath: "/esports/pubg-mobile/events/pmgc-test",
    published: {
      ...emptyCompetition("pubgm", "PMGC Test", "2026-12-01"),
      id: "pmgc-test",
      status: "completed",
      endsOn: "2026-12-10",
      media: { bannerSrc: `/dev/esports-studio-media/${assetName}` },
      sources: [{ url: "https://esports.pubgmobile.com/", label: "Official", checkedAt: "2026-12-10T00:00:00Z" }],
      standings: [{ rank: 1, teamId: "t1", points: 100 }],
      teams: [{ id: "t1", name: "Alpha", shortName: "ALP" }],
    },
  }],
};

const stubUrls = {
  "next/headers": "data:text/javascript," + encodeURIComponent(
    "export async function cookies(){return {getAll:()=>[],get:()=>null}} export async function headers(){return new Headers()}"
  ),
  "@/lib/supabase/server": "data:text/javascript," + encodeURIComponent(
    "export async function createServerClient(){return null}"
  ),
  "@/lib/esports/published-media": "data:text/javascript," + encodeURIComponent(
    "export async function isPublishedCompetitionMedia(){return globalThis.__cleanupIndexingMocks.published} export async function isPublishedSharedEsportsMedia(){return globalThis.__cleanupIndexingMocks.published} export async function publishedEsportsMediaNames(){return globalThis.__cleanupIndexingMocks.published ? new Set([globalThis.__cleanupIndexingMocks.assetName]) : new Set()}"
  ),
  "@/lib/esports/media-storage": "data:text/javascript," + encodeURIComponent(
    "export const esportsMediaName=/^[0-9a-f]{64}\\.(?:webp|svg|png|jpg)$/; export function isEsportsImageName(v){return esportsMediaName.test(v)} export async function readEsportsImage(){return globalThis.__cleanupIndexingMocks.assetBody}"
  ),
  "./staged-event-server": "data:text/javascript," + encodeURIComponent(
    "export function localPilotRepository(){return {editorEvents:async()=>globalThis.__cleanupIndexingMocks.sharedEvents, deletedEvents:async()=>[], publicationRows:async()=>globalThis.__cleanupIndexingMocks.publishedRows}} export async function localPilotPublications(){return {ids:new Set(globalThis.__cleanupIndexingMocks.publishedRows.map(r=>r.id)), records:globalThis.__cleanupIndexingMocks.publishedRows}} export async function stagedEvent(){return null}"
  ),
  "@/lib/esports/staged-event-server": "data:text/javascript," + encodeURIComponent(
    "export function localPilotRepository(){return {editorEvents:async()=>globalThis.__cleanupIndexingMocks.sharedEvents, deletedEvents:async()=>[], publicationRows:async()=>globalThis.__cleanupIndexingMocks.publishedRows}} export async function localPilotPublications(){return {ids:new Set(globalThis.__cleanupIndexingMocks.publishedRows.map(r=>r.id)), records:globalThis.__cleanupIndexingMocks.publishedRows}} export async function stagedEvent(){return null}"
  ),
  "./automation-server": "data:text/javascript," + encodeURIComponent(
    "export async function withAutomationStore(){globalThis.__cleanupIndexingMocks.legacyCalled=true;return [{id:'dup-legacy',game:'bgmi',name:'Legacy Dup',status:'draft',published:false,revision:1}]} export async function publishedCompetitions(){return globalThis.__cleanupIndexingMocks.publishedRows} export async function publishedCompetition(){return null} export async function publishedScheduledCompetitionPaths(){return []} export async function competitionLiveState(){return {feeds:[],managedIds:[],publication:''}} export async function competitionRecordWithMedia(){return null}"
  ),
  "@/lib/esports/automation-server": "data:text/javascript," + encodeURIComponent(
    "export async function withAutomationStore(){globalThis.__cleanupIndexingMocks.legacyCalled=true;return [{id:'dup-legacy',game:'bgmi',name:'Legacy Dup',status:'draft',published:false,revision:1}]} export async function publishedCompetitions(){return globalThis.__cleanupIndexingMocks.publishedRows} export async function publishedCompetition(){return null} export async function publishedScheduledCompetitionPaths(){return []} export async function competitionLiveState(){return {feeds:[],managedIds:[],publication:''}} export async function competitionRecordWithMedia(){return null}"
  ),
  "./studio-server": "data:text/javascript," + encodeURIComponent(
    "export function studioRepository(){return {deletedEvents:async()=>[]}} export async function publicStudioSnapshot(){return {catalog:[],published:[],deleted:[],newsroom:{categories:[],posts:[]},rankings:[]}} export async function studioPublicState(){return []} export async function studioActor(){return 'owner-1'} export async function studioAccess(){return {state:'ready',role:'owner',records:[],gameIds:[],eventIds:[],members:[]}}"
  ),
  "@/lib/esports/studio-server": "data:text/javascript," + encodeURIComponent(
    "export function studioRepository(){return {deletedEvents:async()=>[]}} export async function publicStudioSnapshot(){return {catalog:[],published:[],deleted:[],newsroom:{categories:[],posts:[]},rankings:[]}} export async function studioPublicState(){return []} export async function studioActor(){return 'owner-1'} export async function studioAccess(){return {state:'ready',role:'owner',records:[],gameIds:[],eventIds:[],members:[]}}"
  ),
  "./newsroom-server": "data:text/javascript," + encodeURIComponent(
    "export async function newsroomPublicState(){return {news:[],managedIds:[]}}"
  ),
  "@/lib/esports/newsroom-server": "data:text/javascript," + encodeURIComponent(
    "export async function newsroomPublicState(){return {news:[],managedIds:[]}}"
  ),
};

registerHooks({
  resolve(specifier, context, next) {
    if (stubUrls[specifier]) return { url: stubUrls[specifier], shortCircuit: true };
    if (specifier.startsWith("@/")) {
      const ext = specifier.endsWith(".mjs") ? "" : ".ts";
      return next(new URL("../src/" + specifier.slice(2) + ext, import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});

const mediaRoute = await import("../src/app/dev/esports-studio-media/[asset]/route.ts");
const { default: sitemap } = await import("../src/lib/search-sitemap-inventory.ts");
const { studioCompetitionDirectory } = await import("../src/lib/esports/studio-directory-server.ts");

test("published studio media omits X-Robots-Tag while unpublished drafts keep noindex", async () => {
  mocks.published = true;
  const pubRes = await mediaRoute.GET(new Request(`https://infirals.in/dev/esports-studio-media/${assetName}`), {
    params: Promise.resolve({ asset: assetName }),
  });
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.headers.get("X-Robots-Tag"), null);

  mocks.published = false;
  const draftRes = await mediaRoute.GET(new Request(`https://infirals.in/dev/esports-studio-media/${assetName}`), {
    params: Promise.resolve({ asset: assetName }),
  });
  assert.equal(draftRes.status, 200);
  assert.equal(draftRes.headers.get("X-Robots-Tag"), "noindex, nofollow");
});

test("sitemap includes published /dev/esports-studio-media/ banner images", async () => {
  const entries = await sitemap();
  const eventEntry = entries.find(e => e.url.endsWith("/esports/pubg-mobile/events/pmgc-test"));
  assert(eventEntry, "expected published pubgm event in sitemap");
  assert.deepEqual(eventEntry.images, [`https://infirals.in/dev/esports-studio-media/${assetName}`]);
});

test("studioCompetitionDirectory skips SQLite legacy store when shared publications are enabled", async () => {
  const prev = process.env.ESPORTS_SHARED_PUBLICATIONS_ENABLED;
  process.env.ESPORTS_SHARED_PUBLICATIONS_ENABLED = "true";
  mocks.legacyCalled = false;
  try {
    const dir = await studioCompetitionDirectory({ role: "owner", gameIds: [], eventIds: [] });
    assert.equal(mocks.legacyCalled, false);
    const list = Array.isArray(dir) ? dir : (dir.competitions ?? dir.items ?? Object.values(dir).find(Array.isArray) ?? []);
    assert.equal(list.some(item => item?.id === "dup-legacy"), false);
  } finally {
    if (prev === undefined) delete process.env.ESPORTS_SHARED_PUBLICATIONS_ENABLED;
    else process.env.ESPORTS_SHARED_PUBLICATIONS_ENABLED = prev;
  }
});

test("EventPublicationRepository.purgeEvent clears FKs and deletes shared + legacy mirror rows", async () => {
  const queries = [];
  const client = {
    async query(sql, params) {
      queries.push({ sql: sql.replace(/\s+/g, " ").trim(), params });
      if (sql.includes("from esports_events.events where id = $1 for update")) {
        return { rows: [{ id: "spam-event", draft_revision: 3, deleted_at: "2026-12-13T00:00:00Z" }] };
      }
      return { rows: [], rowCount: 1 };
    },
    release() {},
  };
  const repo = new EventPublicationRepository({ async connect() { return client; } });
  let authorized = false;
  const result = await repo.purgeEvent({
    id: "spam-event",
    expectedRevision: 3,
    authorize: async () => { authorized = true; },
  });
  assert.equal(authorized, true);
  assert.deepEqual(result, { ok: true, id: "spam-event" });
  const sqlText = queries.map(q => q.sql).join("\n");
  assert.match(sqlText, /set local role esports_studio_adapter/);
  assert.match(sqlText, /update esports_events\.events set draft_revision = null, published_revision = null/);
  assert.match(sqlText, /delete from esports_events\.event_updates where event_id = \$1/);
  assert.match(sqlText, /delete from esports_events\.revision_history where event_id = \$1/);
  assert.match(sqlText, /delete from esports_events\.event_revisions where event_id = \$1/);
  assert.match(sqlText, /delete from esports_events\.event_paths where event_id = \$1/);
  assert.match(sqlText, /delete from esports_events\.events where id = \$1/);
  assert.match(sqlText, /esports_studio\.purge_legacy_event_mirror\(\$1\)/);
  assert.match(sqlText, /commit/);
});

test("EventPublicationRepository.purgeEvent rejects non-trashed or stale revision with REVISION_CONFLICT", async () => {
  const client = {
    async query(sql) {
      if (sql.includes("from esports_events.events where id = $1 for update")) {
        return { rows: [{ id: "live-event", draft_revision: 4, deleted_at: null }] };
      }
      return { rows: [] };
    },
    release() {},
  };
  const repo = new EventPublicationRepository({ async connect() { return client; } });
  await assert.rejects(
    () => repo.purgeEvent({ id: "live-event", expectedRevision: 4 }),
    err => err && err.message === "REVISION_CONFLICT"
  );
});
