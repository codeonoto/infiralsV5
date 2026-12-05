import { studioEventPage, studioEventPhases } from "@/lib/esports/studio-events-directory";
import { studioDirectoryForActor } from "@/lib/esports/studio-directory-server";
import { studioActor, studioRepository } from "@/lib/esports/studio-server";
import { StudioError } from "@/lib/esports/studio-repository.mjs";
import { esportsGame } from "@/lib/esports/section-navigation";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

export async function GET(request: Request) {
  const actor = await studioActor(request), repository = studioRepository();
  if (!actor || !repository) return reply({ error: "Sign in to open Events." }, 401);
  const params = new URL(request.url).searchParams;
  const game = esportsGame(params.get("game") ?? undefined), query = (params.get("q") ?? "").slice(0, 140);
  const status = params.get("status") ?? "all", page = Number(params.get("page") ?? "1");
  if (params.has("game") && !game || status !== "all" && !studioEventPhases.some(phase => phase.id === status) ||
    !Number.isSafeInteger(page) || page < 1) return reply({ error: "Choose a valid Events filter." }, 400);
  try {
    const { directory, partial } = await studioDirectoryForActor(repository, actor);
    return reply({ ...studioEventPage(directory.entries, { game, query, status, page }), partial });
  } catch (error) {
    if (error instanceof StudioError && error.code === "FORBIDDEN") return reply({ error: "Events are unavailable for this account." }, 403);
    return reply({ error: "Events could not load. Try again." }, 503);
  }
}
