import {readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";
import "server-only";

export type PollTotals = { counts: Record<string, number>; total: number; voted: string | null };
type PollFile = { polls: Record<string, { counts: Record<string, number>; voters: Record<string, string> }> };

const pollIdPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,149}$/;
const optionPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,149}$/;
const voted = new Map<string, string>();

const memory: PollFile = { polls: {} };
let queue: Promise<unknown> = Promise.resolve();
const directory = process.env.ARTICLE_WORKSPACE_DIRECTORY?.trim();
const file = directory ? path.join(directory, "poll-votes.json") : "";

async function load(): Promise<PollFile> {
  if (!file) return memory;
  try {
    const raw = await readFile(file, "utf8");
    const parsed = JSON.parse(raw) as PollFile;
    return parsed && typeof parsed === "object" && parsed.polls && typeof parsed.polls === "object" ? parsed : memory;
  } catch {
    return memory;
  }
}
async function save(data: PollFile) {
  if (!file) return;
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, JSON.stringify(data), "utf8");
  await rename(temp, file);
}
function serial<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next as Promise<T>;
}

export function validPollId(value: string) {
  return pollIdPattern.test(value);
}

export async function readPoll(pollId: string, voterId: string): Promise<PollTotals> {
  const data = await load();
  const poll = Object.hasOwn(data.polls,pollId) ? data.polls[pollId] : undefined;
  const counts = poll ? { ...poll.counts } : {};
  const total = Object.values(counts).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0);
  const previous = poll?.voters[voterId] ?? (voterId ? voted.get(`${voterId}:${pollId}`) : undefined) ?? null;
  return { counts, total, voted: previous ?? null };
}

export async function savePollVote(pollId: string, optionId: string, voterId: string): Promise<PollTotals> {
  if (!validPollId(pollId) || !optionPattern.test(optionId)) throw new Error("INVALID_POLL");
  return serial(async () => {
    const data = await load();
    const poll = Object.hasOwn(data.polls,pollId) ? data.polls[pollId] : (data.polls[pollId] = { counts: {}, voters: {} });
    const previous = poll.voters[voterId] ?? voted.get(`${voterId}:${pollId}`);
    if (previous) {
      const counts = { ...poll.counts };
      const total = Object.values(counts).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0);
      return { counts, total, voted: previous };
    }
    poll.counts[optionId] = Math.max(0, Number(poll.counts[optionId]) || 0) + 1;
    poll.voters[voterId] = optionId;
    voted.set(`${voterId}:${pollId}`, optionId);
    await save(data);
    const counts = { ...poll.counts };
    const total = Object.values(counts).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0);
    return { counts, total, voted: optionId };
  });
}

/** Test-only reset, mirrors the other in-memory repositories. */
export function resetPollsForTests() {
  for (const key of Object.keys(memory.polls)) delete memory.polls[key];
  voted.clear();
}
