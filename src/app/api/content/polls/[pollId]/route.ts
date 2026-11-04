import {createHash} from "node:crypto";
import {readPoll, savePollVote, validPollId} from "@/lib/content/poll-store";
import {accountSessionUserId} from "@/lib/accounts/signed-in";
import {publicWorkspace} from "@/lib/content/published-workspace";
import {publishedPoll,pollAcceptsVote} from "@/lib/content/poll-policy";
import {studioOriginAllowed} from "@/lib/esports/studio-origin";
import {readRequestText} from "@/lib/security/request-body.mjs";

export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"private, no-store", "Vary":"Cookie", "X-Content-Type-Options":"nosniff"};
const reply = (data:unknown,status=200)=>Response.json(data,{status,headers});
const voterKey = (id:string)=>createHash("sha256").update("infirals-poll-account\0"+id).digest("hex");
type Context = {params:Promise<{pollId:string}>};

export async function GET(_request:Request,{params}:Context) {
  const {pollId} = await params;
  if (!validPollId(pollId)) return reply({error:"Unknown poll."},404);
  try {
    if (!publishedPoll((await publicWorkspace()).published ?? [],pollId)) return reply({error:"Unknown poll."},404);
    const user = await accountSessionUserId();
    return reply(await readPoll(pollId,user ? voterKey(user) : ""));
  } catch { return reply({error:"Poll is unavailable."},503); }
}

export async function POST(request:Request,{params}:Context) {
  const {pollId} = await params;
  if (!validPollId(pollId)) return reply({error:"Unknown poll."},404);
  if (!studioOriginAllowed(request,process.env.MEMBER_PROFILE_ORIGIN,process.env.NODE_ENV==="development")) return reply({error:"Invalid origin."},403);
  const user = await accountSessionUserId();
  if (!user) return reply({error:"Sign in to vote."},401);
  let body:unknown;
  try { body=JSON.parse(await readRequestText(request,1024)); }
  catch { return reply({error:"Invalid vote."},400); }
  if (!body || typeof body!=="object" || Array.isArray(body) || Object.keys(body).length!==1 || !("optionId" in body)) return reply({error:"Choose an option."},400);
  try {
    const poll=publishedPoll((await publicWorkspace()).published ?? [],pollId);
    if (!poll) return reply({error:"Unknown poll."},404);
    if (!pollAcceptsVote(poll,body.optionId)) return reply({error:"This option is unavailable or the poll is closed."},400);
    return reply(await savePollVote(pollId,body.optionId as string,voterKey(user)));
  } catch { return reply({error:"Vote could not be saved."},503); }
}
