"use client";

import { useMemo, useSyncExternalStore } from "react";
import { CheckIcon, ArrowRightIcon } from "@phosphor-icons/react";

const storageKey = "infirals-next-realm-poll-v1";
const pollEvent = "infirals-realm-poll-update";
const options = ["INFIRALS S2", "Spirals S2", "Half Heart S5", "Something new"];
const seeds = [43, 41, 27, 54];
let memoryFallback: string | null = null;
type PollRecord = { counts: number[]; lastVote: number; choice: number };

function snapshot() {
  try { return window.localStorage.getItem(storageKey) ?? memoryFallback; }
  catch { return memoryFallback; }
}
function subscribe(callback: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === storageKey || event.key === null) callback(); };
  window.addEventListener("storage", storage);
  window.addEventListener(pollEvent, callback);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(pollEvent, callback); };
}
function readRecord(raw: string | null): PollRecord {
  const initial = { counts: [...seeds], lastVote: 0, choice: -1 };
  if (!raw) return initial;
  try {
    const value = JSON.parse(raw);
    if (!value || !Array.isArray(value.counts) || value.counts.length !== options.length ||
      !value.counts.every((count: unknown, index: number) => typeof count === "number" && Number.isSafeInteger(count) && count >= seeds[index] && count <= 100000000) ||
      !Number.isSafeInteger(value.lastVote) || value.lastVote <= 0 || value.lastVote > Date.now() + 60000 ||
      !Number.isSafeInteger(value.choice) || value.choice < 0 || value.choice >= options.length) return initial;
    return { counts: value.counts, lastVote: value.lastVote, choice: value.choice };
  } catch { return initial; }
}

const serverSnapshot = JSON.stringify({ counts: seeds, lastVote: 0, choice: -1, locked: false });
function pollSnapshot() {
  const record = readRecord(snapshot());
  return JSON.stringify({ ...record, locked: record.lastVote > 0 });
}
function vote(index: number) {
  const latest = readRecord(snapshot());
  if (latest.lastVote > 0) return;
  const next = { counts: latest.counts.map((count, i) => count + (i === index ? 1 : 0)), lastVote: Date.now(), choice: index };
  memoryFallback = JSON.stringify(next);
  try { window.localStorage.setItem(storageKey, memoryFallback); } catch { /* Retain the vote for this visit if storage is unavailable. */ }
  window.dispatchEvent(new Event(pollEvent));
}
function percentages(counts: number[]) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  const shares = counts.map(count => count / total * 100);
  const rounded = shares.map(share => Math.floor(share));
  const order = shares.map((share, index) => ({ index, fraction: share - rounded[index] })).sort((a, b) => b.fraction - a.fraction);
  const remaining = 100 - rounded.reduce((sum, value) => sum + value, 0);
  for (let i = 0; i < remaining; i++) rounded[order[i].index]++;
  return rounded;
}

export function RealmsPoll() {
  const raw = useSyncExternalStore(subscribe, pollSnapshot, () => serverSnapshot);
  const record = useMemo(() => JSON.parse(raw) as PollRecord & { locked: boolean }, [raw]);
  const hasVoted = record.lastVote > 0;
  const locked = record.locked;
  const shares = percentages(record.counts);

  return <div className="realms-next-poll" aria-labelledby="realms-poll-title">
    <h4 id="realms-poll-title">What should we build next?</h4>
    <div className="realms-poll-options">{options.map((option, i) => {
      const percentage = shares[i];
      return <button key={option} type="button" disabled={locked} onClick={() => vote(i)} aria-pressed={hasVoted && record.choice === i}>
        {hasVoted && <span className="realms-poll-fill" style={{ width: percentage + "%" }} aria-hidden="true" />}
        <span>{option}</span><span className="realms-poll-value">{hasVoted ? percentage + "%" : <ArrowRightIcon size={19} aria-hidden="true" />}{hasVoted && record.choice === i && <CheckIcon size={18} aria-label="Your choice" />}</span>
      </button>;
    })}</div>
  </div>;
}
