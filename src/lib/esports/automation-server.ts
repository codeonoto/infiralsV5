import "server-only";
import { cache } from "react";
import type { AutomationStore } from "./automation-store.mjs";
import type { PublishedCompetition } from "./competition";

export async function withAutomationStore<T>(read: (store: AutomationStore) => T): Promise<T> {
  const { AutomationStore } = await import("./automation-store.mjs");
  const store = new AutomationStore();
  try { return read(store); } finally { store.close(); }
}

// Opt in only after the persistent database and worker have been installed.
export const publishedCompetitions = cache(async (): Promise<PublishedCompetition[]> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return [];
  const records = await withAutomationStore(store => store.published(true)) as PublishedCompetition[];
  if (!records.some(r => r.published.legacyId)) return records;
  const deleted = (await (await import("./studio-server")).publicStudioSnapshot()).deleted;
  return records.filter(r => !r.published.legacyId || !deleted.includes(r.published.legacyId));
});

export const publishedCompetition = cache(async (id: string, game: string): Promise<PublishedCompetition | null> => {
  if (process.env.ESPORTS_AUTOMATION_ENABLED !== "true") return null;
  const record = await withAutomationStore(store => store.publishedRecord(id, game)) as PublishedCompetition | null;
  if (record?.published.legacyId && (await (await import("./studio-server")).publicStudioSnapshot()).deleted.includes(record.published.legacyId)) return null;
  return record;
});
