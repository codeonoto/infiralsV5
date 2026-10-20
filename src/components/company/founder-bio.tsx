"use client";

import { useId, useState } from "react";
import styles from "./company.module.css";

export type FounderBiography = {
  introduction: string;
  chapters: { heading: string; text: string }[];
};

export function FounderBio({ name, biography }: { name: string; biography: FounderBiography }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return <div className={styles.founderBio} data-expanded={expanded}>
    <div id={id}>
      <p className={styles.bioIntroduction}>{biography.introduction}</p>
      <div className={styles.bioChapters}>{biography.chapters.map(chapter => <div key={chapter.heading}>
        <h6>{chapter.heading}</h6><p>{chapter.text}</p>
      </div>)}</div>
    </div>
    <button type="button" className={styles.bioToggle} aria-controls={id} aria-expanded={expanded} aria-label={`${expanded ? "View less" : "View more"} about ${name}`} onClick={() => setExpanded(value => !value)}>{expanded ? "View less" : "View more"}</button>
  </div>;
}
