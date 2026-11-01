import {NextResponse} from "next/server";
import {readPoll, savePollVote, validPollId} from "@/lib/content/poll-store";
import {hasAccountSession} from "@/lib/accounts/signed-in";

export const dynamic = "force-dynamic";
const voterCookie = "infirals_poll_voter";
const cookiePattern = /^[a-f0-9]{32}$/i;

function voterFrom(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === voterCookie && value && cookiePattern.test(value)) return {id: value, fresh: false};
  }
  return {id: crypto.randomUUID().replaceAll("-", ""), fresh: true};
}
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}
function withCookie(response: NextResponse, voter: {id: string; fresh: boolean}, url: string) {
  if (!voter.fresh) return response;
  response.cookies.set(voterCookie, voter.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: url.startsWith("https://"),
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

export async function GET(request: Request, {params}: {params: Promise<{pollId: string}>}) {
  const {pollId} = await params;
  if (!validPollId(pollId)) return NextResponse.json({error: "Unknown poll."}, {status: 404});
  const voter = voterFrom(request);
  const totals = await readPoll(pollId, voter.id);
  return withCookie(NextResponse.json(totals), voter, request.url);
}

export async function POST(request: Request, {params}: {params: Promise<{pollId: string}>}) {
  const {pollId} = await params;
  if (!validPollId(pollId)) return NextResponse.json({error: "Unknown poll."}, {status: 404});
  if (!sameOrigin(request)) return NextResponse.json({error: "Invalid origin."}, {status: 403});
  if (!(await hasAccountSession())) return NextResponse.json({error: "Sign in to vote."}, {status: 401});
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({error: "Invalid vote."}, {status: 400}); }
  const optionId = body && typeof body === "object" && "optionId" in body ? (body as {optionId?: unknown}).optionId : undefined;
  if (typeof optionId !== "string" || !optionId) return NextResponse.json({error: "Choose an option."}, {status: 400});
  const voter = voterFrom(request);
  try {
    const totals = await savePollVote(pollId, optionId, voter.id);
    return withCookie(NextResponse.json(totals), voter, request.url);
  } catch {
    return NextResponse.json({error: "Vote could not be saved."}, {status: 400});
  }
}
