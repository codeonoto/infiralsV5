import { validCompetitionScoring } from "@/lib/esports/competition-scoring.mjs";
import { gameProfiles } from "@/lib/esports/competition-validation.mjs";
import { EventPublicationError } from "@/lib/esports/event-publication-repository.mjs";
import { localPilotRepository } from "@/lib/esports/staged-event-server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { canManageGame } from "@/lib/esports/studio-permissions.mjs";
import { StudioError, type StudioRepository } from "@/lib/esports/studio-repository.mjs";
import { studioActor, studioRepository } from "@/lib/esports/studio-server";
import { readRequestBytes, RequestBodyError } from "@/lib/security/request-body.mjs";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

async function eventAccess(request: Request) {
  const workspace = studioRepository();
  const repository = localPilotRepository();
  if (!workspace || !repository) return null;
  const actor = await studioActor(request);
  const id = new URL(request.url).searchParams.get("event") ?? "";
  if (!actor || !/^[a-z0-9-]{3,96}$/.test(id)) return null;
  const event = await repository.registeredEvent(id);
  if (!event || event.deleted_at || gameProfiles[event.game as keyof typeof gameProfiles]?.format !== "battle-royale") return null;
  const member = await workspace.authorization(actor, id, event.game);
  const canWrite = canManageGame({ role: member.role, game_ids: member.gameIds }, event.game);
  return { repository, workspace, actor, game: event.game, canWrite };
}

export async function GET(request: Request) {
  try {
    const access = await eventAccess(request);
    if (!access) return reply({ error: "Scoring presets are unavailable for this event." }, 404);
    return reply({ presets: await access.repository.scoringPresets(access.game), canWrite: access.canWrite });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  if (!studioOriginAllowed(request, process.env.ESPORTS_STUDIO_ORIGIN, process.env.NODE_ENV === "development"))
    return reply({ error: "Request origin not allowed." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Send a JSON scoring preset." }, 415);
  try {
    const access = await eventAccess(request);
    if (!access?.canWrite) return reply({ error: "You do not have permission to save presets for this game." }, 403);
    const body = JSON.parse(Buffer.from(await readRequestBytes(request, 8 * 1024)).toString("utf8"));
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 80 || !Number.isSafeInteger(body.revision) || body.revision < 0 || !validCompetitionScoring(body.scoring))
      return reply({ error: "Enter a preset name and valid scoring rules." }, 400);
    const { placementPoints, eliminationPoints, tieBreakers } = body.scoring;
    const preset = await access.repository.saveScoringPreset({ game: access.game, name, expectedRevision: body.revision,
      actor: access.actor, scoring: { placementPoints, eliminationPoints, tieBreakers },
      authorize: async (client: Parameters<StudioRepository["access"]>[0]) => {
        const member = await access.workspace.access(client, access.actor, { lockMembership: true });
        if (!canManageGame(member, access.game)) throw new StudioError("FORBIDDEN");
      },
    });
    return reply({ preset }, body.revision === 0 ? 201 : 200);
  } catch (error) {
    return failure(error);
  }
}

function failure(error: unknown) {
  if (error instanceof StudioError && error.code === "FORBIDDEN") return reply({ error: "Scoring presets are unavailable for this event." }, 404);
  if (error instanceof EventPublicationError && error.message === "PRESET_CONFLICT")
    return reply({ error: "That preset already exists or changed. Reload the list and try again." }, 409);
  if (error instanceof RequestBodyError) return reply({ error: "Scoring preset is too large." }, error.status);
  if (error instanceof SyntaxError) return reply({ error: "Use valid JSON scoring rules." }, 400);
  return reply({ error: "Scoring presets could not be loaded or saved." }, 503);
}
