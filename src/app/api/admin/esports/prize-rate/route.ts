import { competitionCurrencies } from "@/lib/esports/competition-prizes";
import { studioActor, studioRepository } from "@/lib/esports/studio-server";
import { canOpenEsports } from "@/lib/esports/studio-permissions.mjs";

const headers = { "Cache-Control": "private, no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

export async function GET(request: Request) {
  const actor = await studioActor(request), repository = studioRepository();
  if (!actor || !repository) return reply({ error: "Sign in to fetch a prize conversion." }, 401);
  try {
    if (!canOpenEsports((await repository.authorization(actor)).role)) return reply({ error: "Prize conversion requires Studio access." }, 403);
  } catch {
    return reply({ error: "Prize conversion requires Studio access." }, 403);
  }
  const currency = new URL(request.url).searchParams.get("currency");
  if (!currency || currency === "INR" || !competitionCurrencies.some(code => code === currency))
    return reply({ error: "Choose a supported foreign currency." }, 400);
  try {
    const response = await fetch(`https://api.frankfurter.dev/v2/providers/ecb/rate/${currency.toLowerCase()}/inr`, {
      next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (result.base !== currency || result.quote !== "INR" || typeof result.rate !== "number" ||
        !Number.isFinite(result.rate) || result.rate <= 0 || result.rate > 100000 ||
        typeof result.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(result.date) || !Number.isFinite(Date.parse(result.date))) throw new Error();
    return reply({ currency, rate: result.rate, date: result.date });
  } catch {
    return reply({ error: "The reference rate is unavailable. You can still apply the original prize amounts." }, 502);
  }
}
