import { requireAdminIdentity } from "@/lib/esports/admin-page-access";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { canEditArticles } from "@/lib/esports/studio-permissions.mjs";
import { esportsTeamDirectoryState, type EsportsDirectoryTeam } from "@/lib/esports/team-directory";

export const runtime = "nodejs";
const teamLimit = 200;
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

function searchText(team: EsportsDirectoryTeam) {
  return [team.name, team.code, team.eventName, team.eventId].join(" ").toLowerCase();
}

export async function GET(request: Request) {
  const identity = await requireAdminIdentity().catch(() => null);
  if (!identity) return reply({ error: "Sign in to the admin area to choose teams.", teams: [] }, 401);
  if (!canEditArticles(identity.role)) return reply({ error: "Not allowed.", teams: [] }, 403);
  // Same origin rule as the Article Room save routes. Browsers do not attach an
  // Origin header to a same-site GET, so only a presented foreign origin is rejected.
  const origin = request.headers.get("origin");
  if (origin && !studioOriginAllowed(request, process.env.ESPORTS_STUDIO_ORIGIN, process.env.NODE_ENV === "development")) {
    return reply({ error: "Open the Article Room on this site to choose teams.", teams: [] }, 403);
  }
  const state = await esportsTeamDirectoryState(identity.actor);
  if (!state.available) return reply({ error: "The esports studio data is not available right now. Team details appear here when it is connected.", teams: [] }, 503);
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 120);
  const teams = (query ? state.teams.filter(team => searchText(team).includes(query)) : state.teams).slice(0, teamLimit);
  return reply({ teams });
}
