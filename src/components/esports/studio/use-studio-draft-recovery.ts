"use client";

import { useEffect, useRef, useState } from "react";
import type { Competition } from "@/lib/esports/competition";
import { readStudioRecovery, updateStudioRecovery, type StudioRecoveryCopy } from "@/lib/esports/studio-draft-recovery";

export function useStudioDraftRecovery(key: string | undefined, revision: number | undefined, draft: Competition | null, rawJson: string | null, dirty: boolean) {
  const [loadedKey, setLoadedKey] = useState<string>();
  const [copy, setCopy] = useState<StudioRecoveryCopy | null>(null);
  const [error, setError] = useState("");
  const token = useRef<string | null>(null);
  const queue = useRef(Promise.resolve());
  const storeReady = !key || loadedKey === key;
  const failed = useRef(false);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    void readStudioRecovery(key).then(record => {
      if (cancelled) return;
      token.current = record?.token ?? null;
      setCopy(record);
      setLoadedKey(key);
    }).catch(() => {
      if (cancelled) return;
      failed.current = true;
      setError("Browser recovery storage is unavailable. Save your draft before leaving.");
      setLoadedKey(key);
    });
    return () => { cancelled = true; };
  }, [key]);

  useEffect(() => {
    if (!key || loadedKey !== key || !revision || !draft || !dirty || copy || failed.current) return;
    const checkpoint = { key, token: crypto.randomUUID(), baseRevision: revision, savedAt: new Date().toISOString(), draft, rawJson };
    let pending = true;
    queue.current = queue.current.then(async () => {
      if (!pending || failed.current) return;
      if (!(await updateStudioRecovery(key, token.current, checkpoint))) {
        failed.current = true;
        setError("Another tab changed the recovery copy. Save this draft before leaving.");
        return;
      }
      token.current = checkpoint.token;
    }).catch(() => {
      failed.current = true;
      setError("Could not keep a recovery copy in this browser. Save your draft before leaving.");
    });
    return () => { pending = false; };
  }, [key, loadedKey, revision, draft, rawJson, dirty, copy]);

  useEffect(() => {
    if (!dirty || (key && !error)) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, key, error]);

  function clear() {
    if (!key) return;
    queue.current = queue.current.then(async () => {
      if (token.current && await updateStudioRecovery(key, token.current, null)) token.current = null;
    }).catch(() => setError("Could not clear the browser recovery copy."));
    setCopy(null);
  }

  return { storeReady, copy, error, clear, accept: () => setCopy(null) };
}
