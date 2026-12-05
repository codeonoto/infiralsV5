import { createHash } from "node:crypto";
import { studioActor, studioRepository } from "@/lib/esports/studio-server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { managesAllGames, canManageGame, canPublishEsports, studioGameIds } from "@/lib/esports/studio-permissions.mjs";
import { withAutomationStore } from "@/lib/esports/automation-server";
import type { AutomationStore } from "@/lib/esports/automation-store.mjs";
import { readRequestBytes, RequestBodyError } from "@/lib/security/request-body.mjs";
import { localPilotRepository, projectPilotNews } from "@/lib/esports/staged-event-server";
import { EventPublicationError } from "@/lib/esports/event-publication-repository.mjs";
import { StudioError, type StudioRepository } from "@/lib/esports/studio-repository.mjs";
import { emptyCompetition } from "@/lib/esports/automation-model.mjs";
import { esportsHref } from "@/lib/esports/section-navigation";
import type { GameId } from "@/lib/esports/types";
import { projectArticleCoverage, publicCoverageOptions } from "@/lib/esports/article-coverage";
import { gameDisplaySettings } from "@/lib/esports/game-display-server";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

function eventDetail(store: AutomationStore, row: NonNullable<ReturnType<AutomationStore["record"]>>) {
  const { id, game, revision, draft, published, checkedAt } = row;
  return { record: { id, game, revision, draft, published: Boolean(published), checkedAt }, history: store.history(id) };
}

async function pilotDetail(detail: Awaited<ReturnType<NonNullable<ReturnType<typeof localPilotRepository>>["editorDetail"]>>, actor?: string) {
  if (!detail) return reply({ error: "This event is unavailable." }, 404);
  const [coverage, display] = await Promise.allSettled([projectArticleCoverage(detail.record.draft), gameDisplaySettings(detail.record.game)]);
  if (coverage.status === "rejected") console.error("Studio linked coverage could not load", coverage.reason);
  if (display.status === "rejected") console.error("Studio game display settings could not load", display.reason);
  return reply({ record: detail.record, history: detail.history, news: projectPilotNews(detail, detail.record.draft.name),
    coverage: coverage.status === "fulfilled" ? coverage.value : [],
    display: display.status === "fulfilled" ? display.value : undefined,
    recoveryScope: actor ? createHash("sha256").update("studio-recovery:" + actor).digest("hex") : undefined });
}

async function authorizedEditor(request: Request) {
  if (process.env.NODE_ENV !== "development" && process.env.ESPORTS_STUDIO_ENABLED !== "true") return null;
  const actor = await studioActor(request);
  const repo = studioRepository();
  if (!actor || !repo) return null;
  const access = await repo.authorization(actor);
  if (!managesAllGames(access.role) && !["game_editor", "editor"].includes(access.role)) return null;
  return { actor, repo, ...access };
}

export async function GET(request: Request) {
  try {
    const access = await authorizedEditor(request);
    if (!access) return reply({ error: "You do not have access to these events." }, 403);
    const games = managesAllGames(access.role) ? studioGameIds : access.gameIds;
    const query = new URL(request.url).searchParams;
    if (query.get("articles") === "1") {
      return reply({ articles: await publicCoverageOptions() });
    }
    const game = query.get("game");
    const id = query.get("id");
    if (game && (!studioGameIds.includes(game) || access.role !== "editor" && !games.includes(game))) return reply({ error: "You do not have access to this game." }, 403);
    const pilot = localPilotRepository();
    if (id && pilot) {
      const view = query.get("view");
      const shared = await pilot.registeredEvent(id);
      if (shared) {
        if (shared.deleted_at || game && game !== shared.game) return reply({ error: "This event is unavailable." }, 404);
        await access.repo.authorization(access.actor, id, shared.game);
        if (view === "history" || view === "archived-history") {
          const before = query.has("before") ? Number(query.get("before")) : null;
          if (before !== null && (!Number.isSafeInteger(before) || before < 1)) return reply({ error: "Choose a valid history page." }, 400);
          const rows = view === "history" ? await pilot.editorHistory(id, before) : await access.repo.archivedHistory(access.actor, id, shared.game, before);
          const history = rows.slice(0, 20);
          return reply({ history, next: rows.length > 20 ? history.at(-1)!.id : null });
        }
        if (view === "archived-revision") {
          const revision = Number(query.get("revision"));
          if (!Number.isSafeInteger(revision) || revision < 1) return reply({ error: "Choose a valid archived revision." }, 400);
          const document = await access.repo.revision(access.actor, id, revision);
          return document ? reply({ document }) : reply({ error: "This archived revision is unavailable." }, 404);
        }
        if (view === "statistics" || view === "revision") {
          const revision = Number(query.get("revision"));
          if (!Number.isSafeInteger(revision) || revision < 1) return reply({ error: "Choose a valid event revision." }, 400);
          if (view === "statistics") {
            const statistics = await pilot.editorStatistics(id, revision);
            return statistics ? reply(statistics) : reply({ error: "This event changed. Reload the editor to see its statistics." }, 409);
          }
          const document = await pilot.editorRevision(id, revision);
          return document ? reply({ document }) : reply({ error: "This revision is unavailable." }, 404);
        }
        return pilotDetail(await pilot.editorDetail(id, view === "workbench", view === "workbench"), access.actor);
      }
    }
    if (!id && pilot) {
      const { studioCompetitionDirectory } = await import("@/lib/esports/studio-directory-server");
      const directoryAccess = await access.repo.directory(access.actor);
      const { summaries, partial } = await studioCompetitionDirectory(directoryAccess);
      if (partial) return reply({ error: "Event data could not load. Try again." }, 503);
      return reply({ records: game ? summaries.filter(record => record.game === game) : summaries });
    }
    if (access.role === "editor") return reply({ error: "This event is unavailable." }, 404);
    const result = await withAutomationStore(store => {
      if (!id) return { records: store.competitionSummaries(game ? [game] : games) };
      const record = store.record(id);
      if (!record || !games.includes(record.game) || (game && record.game !== game)) return null;
      return eventDetail(store, record);
    });
    return result ? reply(result) : reply({ error: "This event is unavailable." }, 404);
  } catch (error) {
    if (error instanceof StudioError && error.code === "FORBIDDEN") return reply({ error: "This event is unavailable." }, 404);
    return reply({ error: "Event data could not load. Try again." }, 503);
  }
}

export async function POST(request: Request) {
  if (!studioOriginAllowed(request, process.env.ESPORTS_STUDIO_ORIGIN, process.env.NODE_ENV === "development")) {
    return reply({ error: "Request origin not allowed." }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Send JSON event data." }, 415);
  try {
    const access = await authorizedEditor(request);
    if (!access) return reply({ error: "You do not have access to these events." }, 403);
    const body = JSON.parse(Buffer.from(await readRequestBytes(request, 12 * 1024 * 1024)).toString("utf8"));
    const pilot = localPilotRepository();
    if (body?.action === "create") {
      const input = body.event;
      const game: GameId = input?.game;
      if (!pilot) return reply({ error: "Shared event creation is unavailable." }, 503);
      if (!studioGameIds.includes(game) || !canManageGame({ role: access.role, game_ids: access.gameIds }, game))
        return reply({ error: "You cannot create events for this game." }, 403);
      if (typeof input.name !== "string" || !input.name.trim() || input.name.length > 180 ||
          typeof input.startsOn !== "string" || typeof input.endsOn !== "string" ||
          typeof input.source !== "string" || typeof input.evidence !== "string" || !input.evidence.trim())
        return reply({ error: "Provide a name, event dates, source and event announcement." }, 400);
      const document = {
        ...emptyCompetition(game, input.name.trim(), input.startsOn, input.endsOn), status: "upcoming",
        year: Number(input.startsOn.slice(0, 4)),
        organizer: typeof input.organizer === "string" ? input.organizer.trim() || null : null,
        sources: [{ url: input.source.trim(), label: "Event announcement", checkedAt: new Date().toISOString() }],
        evidence: [{ field: "Event announcement", quote: input.evidence.trim(), sourceUrl: input.source.trim() }],
      };
      const { id } = document;
      if (await withAutomationStore(store => Boolean(store.record(id))))
        return reply({ error: "This event already exists. Open it from Events." }, 409);
      return pilotDetail(await pilot.create({
        document, canonicalPath: esportsHref(game, "events/" + id), aliases: [esportsHref(game, "ongoing/" + id)], actor: access.actor,
        authorize: async (client: Parameters<StudioRepository["access"]>[0]) => {
          const member = await access.repo.access(client, access.actor, { eventId: id, newGame: game, lockMembership: true });
          if (!canManageGame(member, game)) throw new StudioError("FORBIDDEN");
          const duplicate = await client.query(`select id from esports_studio.events where id=$1
            union select id from esports_studio.catalog where id=$1
            union select id from esports_studio.event_trash where id=$1`, [id]);
          if (duplicate.rowCount) throw new EventPublicationError("REVISION_CONFLICT");
        },
      }));
    }
    if (!body || !["save", "publish", "unpublish", "restore", "media"].includes(body.action) ||
        !Number.isInteger(body.revision) || body.revision < 1 || typeof body.id !== "string") {
      return reply({ error: "Choose an event and a valid action." }, 400);
    }
    if (body.reviewedPublishedRevision !== undefined && body.reviewedPublishedRevision !== null &&
        (!Number.isSafeInteger(body.reviewedPublishedRevision) || body.reviewedPublishedRevision < 1))
      return reply({ error: "Choose a valid published revision for review." }, 400);
    const registration = pilot && await pilot.registeredEvent(body.id);
    if (registration?.deleted_at) return reply({ error: "This event is unavailable." }, 404);
    const shared = registration && await pilot?.editorDetail(body.id, true, true);
    if (pilot && shared) {
      await access.repo.authorization(access.actor, body.id, shared.record.game);
      const publicationAction = body.action === "publish" || body.action === "unpublish";
      if (publicationAction && !canPublishEsports(access.role)) return reply({ error: "Ask a workspace publisher to publish this draft." }, 403);
      if (Array.isArray(body.document?.articleLinks)) {
        const linked = new Set(shared.record.draft.articleLinks?.map((link: {id:string}) => link.id));
        const added = body.document.articleLinks.filter((link: {id:string} | null) => link && !linked.has(link.id));
        if (added.length) {
          const published = new Set((await publicCoverageOptions()).map(article => article.id));
          if (added.some((link: {id:string}) => !published.has(link.id))) return reply({ error: "Choose articles published in Article Room." }, 400);
        }
      }
      return pilotDetail(await pilot.edit({
        id: body.id, game: shared.record.game, expectedRevision: body.revision, reviewedPublishedRevision: body.reviewedPublishedRevision, action: body.action,
        document: body.document, media: body.media, historyId: body.historyId, actor: access.actor,
        deferStatistics: body.deferStatistics === true,
        deferHistory: body.deferHistory === true,
        authorize: async (client:Parameters<StudioRepository["access"]>[0]) => {
          const member = await access.repo.access(client, access.actor, { eventId: body.id, newGame: shared.record.game, lockMembership: true });
          if (publicationAction && !canPublishEsports(member.role)) throw new StudioError("FORBIDDEN");
          return member;
        },
      }));
    }
    if (access.role === "editor") return reply({ error: "You cannot manage this event." }, 403);
    return await withAutomationStore(store => {
      const existing = store.record(body.id);
      if (!existing || !canManageGame({ role: access.role, game_ids: access.gameIds }, existing.game)) {
        return reply({ error: "You cannot manage this event." }, 403);
      }
      const { action, id, revision, document } = body;
      let updated;
      switch (action) {
        case "unpublish": updated = store.unpublish(id, revision, access.actor); break;
        case "media": updated = store.updateMedia(id, revision, body.media, access.actor); break;
        case "restore": updated = store.restore(id, body.historyId, revision, access.actor); break;
        default:
          if (!document || document.id !== id || document.game !== existing.game) {
            return reply({ error: "The event identity does not match." }, 400);
          }
          updated = store.write(document, { actor: access.actor, revision, publish: action === "publish" });
      }
      if (!updated) throw Error("CONFLICT");
      return reply(eventDetail(store, updated));
    });
  } catch (error) {
    if (error instanceof RequestBodyError) return reply({ error: "Use event data smaller than 12 MB." }, error.status);
    if (error instanceof SyntaxError) return reply({ error: "The event JSON is invalid." }, 400);
    if (error instanceof StudioError && error.code === "FORBIDDEN") return reply({ error: "You cannot manage this event." }, 403);
    if (error instanceof EventPublicationError && error.message !== "REVISION_CONFLICT") return reply({ error: error.message }, 400);
    if (error instanceof Error) {
      if (error.message === "CONFLICT" || error.message === "REVISION_CONFLICT") return reply({ error: "This event changed. Reload it before saving." }, 409);
      if (/^(Choose|Enter|Daily|Invalid|Provide|Use|Add|Check|Complete|Completed|A BR|Results|Team|Match|Map|Bracket|Upcoming|Event|Awards|Automated)/.test(error.message)) {
        return reply({ error: error.message }, 400);
      }
    }
    return reply({ error: "Could not save the event. Try again." }, 503);
  }
}
