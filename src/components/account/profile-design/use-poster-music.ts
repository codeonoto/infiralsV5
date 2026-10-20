"use client";
import { useEffect, useState } from "react";
import type { PosterMusicMetadata, ProfilePoster } from "./profile-poster";

export function usePosterMusic(selection: ProfilePoster["spotify"], current: PosterMusicMetadata | null = null) {
  const [attempt, setAttempt] = useState(0);
  const key = `${selection?.kind}:${selection?.id}`;
  const [state, setState] = useState<{ key: string; loading: boolean; metadata: PosterMusicMetadata | null; error: string }>({ key, loading: Boolean(selection && !current), metadata: current, error: "" });
  const kind = selection?.kind, id = selection?.id;
  useEffect(() => {
    const controller = new AbortController();
    if (!kind || !/^(jiosaavn|soundcloud)_/.test(kind) || current) return;
    void fetch(`/api/profile-poster/music?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id!)}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(22000)]) })
      .then(async response => {
        if (!response.ok) throw new Error("Music details could not be loaded. Try again.");
        return response.json() as Promise<{ metadata: PosterMusicMetadata }>;
      }).then(data => { if (!controller.signal.aborted) setState({ key, loading: false, metadata: data.metadata, error: "" }); })
      .catch(() => { if (!controller.signal.aborted) setState({ key, loading: false, metadata: null, error: "Music details could not be loaded. Try again." }); });
    return () => controller.abort();
  }, [kind, id, key, current, attempt]);
  return { ...(current ? { loading: false, metadata: current, error: "" } : !kind || !/^(jiosaavn|soundcloud)_/.test(kind) ? { loading: false, metadata: null, error: "" } : state.key === key ? state : { loading: true, metadata: null, error: "" }), retry: () => { setState({ key, loading: true, metadata: null, error: "" }); setAttempt(n => n + 1); } };
}
