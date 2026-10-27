"use client";

import { useEffect, useRef } from "react";
import s from "./workspace-dark.module.css";

export function EsportsBackground({ poster, decorations = true }: { poster: boolean; decorations?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = layer.current;
    if (!poster || !element) return;
    const syncVisibility = () => element.style.setProperty("--es-glow-play-state", document.hidden ? "paused" : "running");
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, [poster]);

  return <div ref={layer} aria-hidden="true" data-esports-background="tailwind" className={poster ? s.posterBackground : "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_48%_16%,#322d33_0%,#272329_48%,#211e23_100%)]"}>{poster && decorations && <div className={s.backgroundShapes}><span className={s.backgroundTear} /><span className={s.backgroundRing} /><span className={s.backgroundBolts} /></div>}</div>;
}
