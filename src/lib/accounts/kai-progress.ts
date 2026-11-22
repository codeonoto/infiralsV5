type KaiProgress = { age?: number; challengeId?: string };
type StoredProgress = KaiProgress & { expiresAt: number; version: 2 };
const progressKey = "infirals-kai-progress";
const lifetime = 15 * 60 * 1000;
let memory: StoredProgress | undefined;

export function readKaiProgress(): KaiProgress {
  try {
    const stored = JSON.parse(sessionStorage.getItem(progressKey) ?? "null") ?? memory;
    if (!stored || !Number.isFinite(stored.expiresAt) || stored.expiresAt <= Date.now()) return {};
    // Earlier builds also stored slider selections under this key.
    const age = stored.version === 2 && Number.isInteger(stored.age) && stored.age >= 0 && stored.age < 18 ? stored.age : undefined;
    const challengeId = typeof stored.challengeId === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(stored.challengeId)
      ? stored.challengeId : undefined;
    return { age, challengeId };
  } catch {
    return memory && memory.expiresAt > Date.now() ? { age: memory.age, challengeId: memory.challengeId } : {};
  }
}

export function saveKaiProgress(progress: KaiProgress) {
  memory = { ...readKaiProgress(), ...progress, version: 2, expiresAt: Date.now() + lifetime };
  try { sessionStorage.setItem(progressKey, JSON.stringify(memory)); } catch {}
}

export function clearKaiProgress() {
  memory = undefined;
  try { sessionStorage.removeItem(progressKey); } catch {}
}

export type { KaiProgress };
