import { publicCompetitionReport } from "@/lib/esports/public-competition-report";
import { competitionScorecard, competitionTeamMatches } from "@/lib/esports/competition-scorecard";
import { competitionTeamProfile } from "@/lib/esports/competition-team-profile";
import { esportsGame } from "@/lib/esports/section-navigation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const game = esportsGame(searchParams.get("game") ?? undefined);
  const eventId = searchParams.get("event");
  const matchId = searchParams.get("match");
  const stageId = searchParams.get("stage");
  const teamId = searchParams.get("team");
  const profile = searchParams.get("view") === "profile";
  const validMatch = matchId && matchId.length <= 100 && !searchParams.has("stage") && !searchParams.has("team");
  const validTeam = !searchParams.has("match") && teamId && teamId.length <= 100 &&
    (stageId ? stageId.length <= 100 : profile && !searchParams.has("stage"));
  if (!game || !eventId || !/^[a-z0-9-]{3,100}$/.test(eventId) || (!validMatch && !validTeam)) {
    return new Response(null, { status: 400 });
  }
  const event = await publicCompetitionReport(eventId, game);
  const scorecard = event && (matchId ? competitionScorecard(event, matchId)
    : teamId && profile ? competitionTeamProfile(event,teamId,stageId ?? undefined)
    : stageId && teamId ? competitionTeamMatches(event, stageId, teamId) : undefined);
  return scorecard ? Response.json(scorecard, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } })
    : new Response(null, { status: 404 });
}
