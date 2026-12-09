"use client";

import { useEffect, useState } from "react";
import styles from "./launch.module.css";

const diaryDays = ["M", "T", "W", "T", "F", "S", "S"] as const;

interface LocalDiaryStamp {
  dateLabel: string;
  weekdayIndex: number;
}

export function DiaryPageHeader({ heading, entryNo }: { heading: string; entryNo: string }) {
  const [stamp, setStamp] = useState<LocalDiaryStamp | null>(null);

  useEffect(() => {
    const now = new Date();
    const formatted = new Intl.DateTimeFormat(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(now);
    const weekdayIndex = (now.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
    const frame = window.requestAnimationFrame(() => {
      setStamp({ dateLabel: formatted, weekdayIndex });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div className={styles.diaryHeader} aria-hidden="true">
      <div className={styles.diaryHeaderLeft}>
        <span className={styles.diaryHeadingHand}>{heading}</span>
        <span className={styles.diaryEntryTag}>Note {entryNo}</span>
      </div>

      <div className={styles.diaryHeaderRight}>
        <div className={styles.diaryDateRow}>
          <span className={styles.diaryMetaLabel}>Date</span>
          <span className={styles.diaryDateFill}>{stamp ? stamp.dateLabel : "\u00A0"}</span>
        </div>
        <div className={styles.diaryWeekRow}>
          {diaryDays.map((day, idx) => (
            <span
              key={`${day}-${idx}`}
              className={stamp && idx === stamp.weekdayIndex ? styles.diaryDayActive : styles.diaryDay}
            >
              {day}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
