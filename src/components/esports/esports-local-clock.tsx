"use client";

import { useEffect, useState } from "react";
import s from "./esports-sidebar.module.css";

export function EsportsLocalClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function update() {
      clearTimeout(timer);
      if (document.hidden) return;
      const current = new Date();
      setNow(current);
      timer = setTimeout(update, 60_000 - current.getTime() % 60_000);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const date = now?.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const time = now?.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return <div className={s.clockSlot}>
    <time className={s.localClock} dateTime={now?.toISOString()} title="Local date and time"
      aria-label={now ? `Local time ${time}, ${date}` : undefined} aria-hidden={!now || undefined}>
      <strong>{time ?? "00:00"}</strong><span>{date ?? "00 MMM 0000"}</span>
    </time>
  </div>;
}
