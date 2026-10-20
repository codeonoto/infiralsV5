"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { gameCategories } from "@/lib/member-profile/game-catalog.mjs";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileTooltip } from "./profile-tooltip";
import type { LibraryGame } from "./profile-games-model";
import styles from "./profile-game-categories.module.css";
import fieldStyles from "./profile-public-profile.module.css";

const colors: Record<string, string> = {
  fps: "#48ad6e", souls: "#e36363", "souls-like": "#e36363",
  action: "#e8944c", adventure: "#4ba8c6", rpg: "#a27ae0",
  "role-playing games": "#a27ae0", strategy: "#648bd7", sandbox: "#c6a345",
  survival: "#7b9a52", puzzle: "#c879b4", racing: "#db795d",
  sports: "#43aa9c", simulation: "#7892a5", indie: "#b58a60",
  arcade: "#d29a43", aaa: "#b0a04d", others: "#8b9498",
};
const extraColors = ["#648bd7", "#c879b4", "#43aa9c", "#db795d", "#a27ae0"];
function categoryColor(category: string) {
  const key = category.toLowerCase();
  if (colors[key]) return colors[key];
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return extraColors[hash % extraColors.length];
}

export function ProfileGameCategories({ game }: { game: LibraryGame }) {
  const categories = gameCategories(game);
  const categoryKey = categories.join("\u0000");
  const total = categories.length;
  const rowRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [visibleCount, setVisibleCount] = useState(0);
  const [paint, setPaint] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    const row = rowRef.current;
    const probe = measureRef.current;
    if (!row || !probe) return;
    function fit() {
      if (!row || !probe) return;
      const available = row.clientWidth;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const widths = Array.from(probe.children).map(child => (child as HTMLElement).offsetWidth);
      const moreWidth = widths.at(-1) ?? 20;
      let count = Math.min(3, total);
      while (count > 0) {
        const overflow = total > count;
        const width = widths.slice(0, count).reduce((sum, width) => sum + width, 0)
          + gap * Math.max(0, count - 1) + (overflow ? moreWidth + gap : 0);
        if (width <= available) break;
        count--;
      }
      setVisibleCount(current => current === count ? current : count);
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    observer.observe(probe);
    return () => observer.disconnect();
  }, [categoryKey, total]);
  function capture(button: HTMLButtonElement) {
    const computed = getComputedStyle(button);
    setPaint({ "--font-profile-card": computed.getPropertyValue("--font-profile-card"), "--profile-text-color": computed.color } as CSSProperties);
  }
  const badge = (category: string) =>
    <span key={category} className={styles.badge} style={{ "--category-dot": categoryColor(category) } as CSSProperties}>
      <i className={styles.dot} aria-hidden="true" /><span className={styles.label}>{category}</span>
    </span>;
  return <span ref={rowRef} className={styles.badges} aria-label="Game categories">{categories.slice(0, visibleCount).map(badge)}
    {categories.length > visibleCount && <ProfileTooltip align="start" trigger={<button type="button" className={styles.more} aria-label={`Show all ${categories.length} categories for ${game.name}`} onFocus={event => capture(event.currentTarget)} onPointerEnter={event => capture(event.currentTarget)}>…</button>}>
      <ProfileGlassCard className={fieldStyles.dobTooltip} style={paint}>
        <span className={`${styles.badges} ${styles.tooltipBadges}`}>{categories.map(badge)}</span>
      </ProfileGlassCard>
    </ProfileTooltip>}
    <span ref={measureRef} className={styles.measure} aria-hidden="true">{categories.slice(0, 3).map(badge)}<span className={styles.more}>…</span></span>
  </span>;
}
