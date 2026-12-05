import { competitionMatchReport, competitionPlayerReport, competitionStageReport } from "@/lib/esports/competition-entity-report";
import { publicCompetitionReport } from "@/lib/esports/public-competition-report";
import { esportsGame } from "@/lib/esports/section-navigation";

const publicId = (value: string | null): value is string => Boolean(value && value.length <= 150 && value.trim() === value);

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const game = esportsGame(params.get("game") ?? undefined);
  const event = params.get("event");
  const kind = params.get("kind");
  const id = params.get("id");
  const team = params.get("team");
  if (!game || !event || !/^[a-z0-9-]{3,150}$/.test(event) || !publicId(id) ||
      !(kind === "stage" || kind === "match" || kind === "player" && publicId(team))) {
    return new Response(null, { status: 400 });
  }
  const document = await publicCompetitionReport(event,game);
  if (!document) return new Response(null, { status: 404 });
  const report = kind === "stage" ? competitionStageReport(document, id)
    : kind === "player" && team ? competitionPlayerReport(document, team, id)
    : competitionMatchReport(document, id);
  return report ? Response.json(report, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } })
    : new Response(null, { status: 404 });
}
