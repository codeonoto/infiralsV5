import { defaultGameDisplay, hideableEventSections } from "@/lib/esports/game-display";
import { gameProfiles } from "@/lib/esports/competition-validation.mjs";
import { EventPublicationError } from "@/lib/esports/event-publication-repository.mjs";
import { esportsGame } from "@/lib/esports/section-navigation";
import { localPilotRepository } from "@/lib/esports/staged-event-server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { canManageGame } from "@/lib/esports/studio-permissions.mjs";
import { StudioError, type StudioRepository } from "@/lib/esports/studio-repository.mjs";
import { studioActor, studioRepository } from "@/lib/esports/studio-server";
import { readRequestBytes, RequestBodyError } from "@/lib/security/request-body.mjs";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

async function settingsAccess(request: Request) {
  const game = esportsGame(new URL(request.url).searchParams.get("game") ?? undefined);
  const events = localPilotRepository(), workspace = studioRepository(), actor = await studioActor(request);
  if (!game || !events || !workspace || !actor) return null;
  const member = await workspace.authorization(actor);
  if (!canManageGame({ role: member.role, game_ids: member.gameIds }, game)) return null;
  return { game, events, workspace, actor };
}

export async function GET(request: Request) {
  try {
    const access = await settingsAccess(request);
    if (!access) return reply({ error: "Game settings are unavailable for this account." }, 404);
    const settings = await access.events.gameDisplay(access.game) ?? defaultGameDisplay;
    const hiddenSections = settings.hiddenSections.filter(section => hideableEventSections.some(([id]) => id === section));
    return reply({ settings: { ...settings, hiddenSections } });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  if (!studioOriginAllowed(request, process.env.ESPORTS_STUDIO_ORIGIN, process.env.NODE_ENV === "development"))
    return reply({ error: "Request origin not allowed." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Send JSON game settings." }, 415);
  try {
    const access = await settingsAccess(request);
    if (!access) return reply({ error: "You do not have permission to edit this game." }, 403);
    const body = JSON.parse(Buffer.from(await readRequestBytes(request, 4096)).toString("utf8"));
    const { revision, hiddenSections } = body ?? {};
    if (!Number.isSafeInteger(revision) || revision < 0 ||
      typeof body.displayName !== "string" || body.displayName.length > 80 ||
      typeof body.winLabel !== "string" || body.winLabel.length > 20 ||
      !Array.isArray(hiddenSections) || hiddenSections.length > hideableEventSections.length || new Set(hiddenSections).size !== hiddenSections.length ||
      hiddenSections.some(section => !hideableEventSections.some(([id]) => id === section)))
      return reply({ error: "Check the display labels and event sections." }, 400);
    const winLabel = body.winLabel.trim() || null;
    if (winLabel && gameProfiles[access.game].format !== "battle-royale") return reply({ error: "Win labels are for Battle Royale games." }, 400);
    const settings = await access.events.saveGameDisplay({ game: access.game, actor: access.actor, expectedRevision: revision,
      displayName: body.displayName.trim() || null, winLabel, hiddenSections,
      authorize: async (db: Parameters<StudioRepository["access"]>[0]) => {
        const member = await access.workspace.access(db, access.actor, { lockMembership: true });
        if (!canManageGame(member, access.game)) throw new StudioError("FORBIDDEN");
      },
    });
    return reply({ settings });
  } catch (error) { return failure(error); }
}

function failure(error: unknown) {
  if (error instanceof StudioError && error.code === "FORBIDDEN") return reply({ error: "Game settings are unavailable for this account." }, 404);
  if (error instanceof EventPublicationError && error.message === "DISPLAY_CONFLICT")
    return reply({ error: "Another editor saved these settings. Reload before updating." }, 409);
  if (error instanceof RequestBodyError) return reply({ error: "Settings data is too large." }, error.status);
  if (error instanceof SyntaxError) return reply({ error: "Use valid JSON for game settings." }, 400);
  return reply({ error: "Game settings could not be loaded or saved." }, 503);
}
