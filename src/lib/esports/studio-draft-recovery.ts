import type { Competition } from "./competition";

export type StudioRecoveryCopy = {
  key: string;
  token: string;
  baseRevision: number;
  savedAt: string;
  draft: Competition;
  rawJson: string | null;
};

let connection: Promise<IDBDatabase> | undefined;

function recoveryDatabase() {
  return connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(Error("Browser storage is unavailable.")); return; }
    const request = indexedDB.open("infirals-studio-recovery", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts", { keyPath: "key" });
    request.onsuccess = () => {
      request.result.onversionchange = () => { request.result.close(); connection = undefined; };
      resolve(request.result);
    };
    request.onerror = () => { connection = undefined; reject(request.error); };
    request.onblocked = () => reject(Error("Close other Studio tabs to use draft recovery."));
  });
}

export async function readStudioRecovery(key: string): Promise<StudioRecoveryCopy | null> {
  const db = await recoveryDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction("drafts").objectStore("drafts").get(key);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

/** The token protects another tab's recovery copy from an older tab's save or discard. */
export async function updateStudioRecovery(key: string, expected: string | null, copy: StudioRecoveryCopy | null) {
  const db = await recoveryDatabase();
  return new Promise<boolean>((resolve, reject) => {
    const transaction = db.transaction("drafts", "readwrite");
    const store = transaction.objectStore("drafts");
    const request = store.get(key);
    let updated = false;
    request.onsuccess = () => {
      const existing: StudioRecoveryCopy | undefined = request.result;
      if ((existing?.token ?? null) !== expected) return;
      if (copy) store.put(copy);
      else store.delete(key);
      updated = true;
    };
    transaction.oncomplete = () => resolve(updated);
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}
