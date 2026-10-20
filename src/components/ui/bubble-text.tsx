"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./bubble-text.module.css";

interface BubbleTextProps {
  text?: string;
  className?: string;
  underline?: readonly string[];
  tone?: "light" | "dark";
}

/** A neighbour-aware hover treatment that keeps the original text width stable. */
export function BubbleText({ text = "Bubbbbbbbble text", className, underline = [], tone = "light" }: BubbleTextProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const ranges = underline.flatMap((phrase, index) => {
    const start = text.indexOf(phrase);
    return start < 0 ? [] : [{ start, end: start + phrase.length, color: index === 0 ? "green" : "yellow" }];
  });
  const tokens = Array.from(text.matchAll(/\S+|\s+/g), (match) => ({ token: match[0], start: match.index }));

  return <span className={cn(styles.root, className)} data-bubble-tone={tone} onPointerLeave={() => setHoveredIndex(null)} onPointerOver={(event) => {
    if (event.pointerType !== "mouse") return;
    const letter = (event.target as HTMLElement).closest<HTMLElement>("[data-bubble-index]");
    if (letter) setHoveredIndex(Number(letter.dataset.bubbleIndex));
  }}>
    <span className="sr-only">{text}</span>
    <span aria-hidden="true">{tokens.map(({ token, start }) => {
      if (/^\s+$/.test(token)) return token.split("\n").map((part, index) => <span key={`${start}-${index}`}>{index > 0 && <br/>}{part}</span>);
      const marked = ranges.find((range) => start >= range.start && start < range.end);
      return <span key={start} className={cn(styles.word, marked && "marker-keyword")} data-marker-kind={marked ? "underline" : undefined} data-marker-color={marked?.color} data-marked={marked ? "true" : undefined}>{Array.from(token).map((char, index) => {
        const position = start + index;
        const distance = hoveredIndex === null ? -1 : Math.abs(hoveredIndex - position);
        return <span key={position} data-bubble-index={position} data-distance={distance} className={styles.letter}>
          <span className={styles.measure}>{char}</span>
          <span className={styles.glyph}>{char}</span>
        </span>;
      })}</span>;
    })}</span>
  </span>;
}
