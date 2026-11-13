import { studioActor, studioRepository } from "@/lib/esports/studio-server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { managesAllGames, canManageGame } from "@/lib/esports/studio-permissions.mjs";
import { withAutomationStore } from "@/lib/esports/automation-server";
import { gameProfiles } from "@/lib/esports/automation-model.mjs";
import type { Competition } from "@/lib/esports/competition";
import { seedSources } from "../../../../../../scripts/esports/source-worker.mjs";

export const runtime = "nodejs";
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
async function identity(request: Request) {
  if (process.env.NODE_ENV !== "development" && process.env.ESPORTS_STUDIO_ENABLED !== "true") return null;
  const actor = await studioActor(request), repo = studioRepository();
  if (!actor || !repo) return null;
  const access = await repo.authorization(actor);
  if (!managesAllGames(access.role) && access.role !== "game_editor") return null;
  return { actor, ...access };
}
export async function GET(request: Request) {
  try {
    const access = await identity(request); if (!access) return reply({ error: "You do not have access to automation." }, 403);
    const games = managesAllGames(access.role) ? Object.keys(gameProfiles) : access.gameIds;
    const query = new URL(request.url).searchParams, requested = query.get("game"), id = query.get("id");
    if (requested && !games.includes(requested)) return reply({ error: "You cannot read this game’s automation data." }, 403);
    const snapshot = await withAutomationStore(store => {
      if (id) {
        const record = store.record(id);
        if (!record || !games.includes(record.game) || requested && record.game !== requested) return null;
        const proposalId = query.get("proposal");
        if (proposalId) return { proposal: store.proposal(id, Number(proposalId)) };
        return { record, history: store.history(id), proposals: store.proposals(id, false) };
      }
      const data = store.snapshot(requested ? [requested] : games, new Date().toISOString(), true);
      if (managesAllGames(access.role)) data.usage = store.usage();
      return data;
    });
    // Global operational logs can contain event names from other game desks.
    if (!snapshot) return reply({ error: "This event is unavailable." }, 404);
    if (!managesAllGames(access.role) && "runs" in snapshot) snapshot.runs = [];
    return reply(snapshot);
  } catch { return reply({ error: "Automation data is unavailable. Check the worker database configuration." }, 503); }
}
export async function POST(request: Request) {
  if (!studioOriginAllowed(request, process.env.ESPORTS_STUDIO_ORIGIN, process.env.NODE_ENV === "development")) return reply({ error: "This request origin is not allowed." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Send JSON data." }, 415);
  try {
    const access = await identity(request); if (!access) return reply({ error: "You do not have access to automation." }, 403);
    const reader = request.body?.getReader(); if (!reader) return reply({ error: "Send event data." }, 400);
    const chunks: Uint8Array[] = []; let length = 0;
    while (true) { const item = await reader.read(); if (item.done) break; length += item.value.byteLength; if (length > 12 * 1024 * 1024) { await reader.cancel(); return reply({ error: "Use event data smaller than 12 MB." }, 413); } chunks.push(item.value); }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (["configure", "backfill", "retry", "scan"].includes(body.action)) {
      if (!managesAllGames(access.role)) return reply({ error: "An administrator must change the automation schedule." }, 403);
      return await withAutomationStore(store => {
        if (body.action === "configure") store.configure(body.config, access.actor);
        if (body.action === "backfill") { store.seed(); seedSources(store); store.log("backfill", "2026 discovery and registered inventories queued. Search results do not establish complete coverage."); }
        if (body.action === "retry") store.retry();
        if (body.action === "scan") { store.seed(2026); seedSources(store); store.retry(); for (const row of store.db.prepare('SELECT id FROM sources WHERE enabled=1').all()) store.requestCheck(row.id); store.log("requested", "An administrator requested a source scan."); }
        return reply({ ok: true });
      });
    }
    if (["source-register", "source-settings", "source-check"].includes(body.action)) return await withAutomationStore(store => {
      const source = body.action === "source-register" ? body.source : store.source(body.sourceId);
      if (!source || !canManageGame({ role: access.role, game_ids: access.gameIds }, source.game)) return reply({ error: "You cannot manage this source." }, 403);
      if (!source.eventId && !managesAllGames(access.role)) return reply({ error: "An administrator must change inventory sources." }, 403);
      if (body.action === "source-register") {
        if (!source.context || JSON.stringify(source.context).length > 20000) return reply({ error: "Use a smaller source context." }, 400);
        store.registerSource(source);
      }
      if (body.action === "source-settings") store.sourceSettings(body.sourceId, body.settings, access.actor);
      if (body.action === "source-check") store.requestCheck(body.sourceId);
      return reply({ ok: true });
    });
    if (!["save", "publish", "unpublish", "lock", "resume", "restore", "accept-proposal", "link-duplicate", "media"].includes(body.action) || !Number.isInteger(body.revision) || body.revision < 0 || typeof body.id !== "string") return reply({ error: "Choose a saved event and a valid action." }, 400);
    return await withAutomationStore(store => {
      const existing = store.record(body.id), document = body.document as Competition;
      const game = existing?.game ?? document?.game;
      if (!canManageGame({ role: access.role, game_ids: access.gameIds }, game)) return reply({ error: "You cannot manage this game." }, 403);
      if (body.action === "unpublish") return reply({ record: store.unpublish(body.id, body.revision, access.actor) });
      if(body.action==='media')return reply({record:store.updateMedia(body.id,body.revision,body.media,access.actor)});
      if (body.action === "resume") return reply({ record: store.resume(body.id, body.revision, access.actor) });
      if (body.action === "restore") return reply({ record: store.restore(body.id, body.historyId, body.revision, access.actor) });
      if (body.action === "accept-proposal") return reply({ record: store.acceptProposal(body.id, body.proposalId, body.revision, access.actor) });
      if (body.action === "link-duplicate") return reply({ record: store.linkDuplicate(body.id, body.targetId, body.revision, access.actor) });
      if (body.action === "lock") {
        if (typeof body.locked !== "boolean") return reply({ error: "Choose a valid lock state." }, 400);
        return reply({ record: store.lock(body.id, body.revision, body.locked, access.actor) });
      }
      if (!document || document.id !== body.id) return reply({ error: "The event ID does not match." }, 400);
      return reply({ record: store.write(document, { actor: access.actor, revision: body.revision, publish: body.action === "publish" }) });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "CONFLICT") return reply({ error: "This event changed. Reload it before saving." }, 409);
    if (error instanceof SyntaxError) return reply({ error: "The event JSON is invalid." }, 400);
    // Validation messages contain no credentials or provider response bodies.
    if (error instanceof Error && /^(Choose|Enter|Daily|Invalid|Provide|Use|Add|Check|Complete|Completed|A BR|Results|Team|Match|Map|Bracket|Upcoming|Event|Awards|Automated)/.test(error.message)) return reply({ error: error.message }, 400);
    return reply({ error: "The update could not be saved. Your edits are still open." }, 503);
  }
}
