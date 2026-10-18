"use client";

import { useState } from "react";
import { Lightning, Trophy } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { getWebsiteProgress } from "./profile-website-progress-model";
import styles from "./profile-website-level.module.css";

export function ProfileWebsiteLevel({ completed }: { completed: string[] }) {
  const [selected, setSelected] = useState<"xp" | "achievements" | null>(null);
  const { xp, current, next, fill, unlocked, achievementTotal } = getWebsiteProgress(completed);
  const rings = [
    { id: "xp" as const, radius: 47, color: "#c6a947", fill, label: "Website XP", value: `${xp} XP`, detail: next ? `${next.threshold - xp} XP to level ${next.level}` : "All preview levels unlocked" },
    { id: "achievements" as const, radius: 33, color: "#859b69", fill: unlocked / achievementTotal * 100, label: "Achievements", value: `${unlocked} / ${achievementTotal}`, detail: "Website milestones only" },
  ];
  const active = rings.find(ring => ring.id === selected);
  return <ProfileGlassCard className={styles.card} aria-labelledby="overview-website-level-title">
    <h2 id="overview-website-level-title">Website level</h2>
    <div className={styles.chart}>
      <svg viewBox="0 0 120 120" aria-label="Website XP and achievement progress">
        {rings.map(ring => <g key={ring.id}>
          <circle cx="60" cy="60" r={ring.radius} className={styles.track} />
          {ring.fill > 0 && <circle cx="60" cy="60" r={ring.radius} fill="none" stroke={ring.color} strokeWidth="9" strokeLinecap="round" pathLength="100" strokeDasharray={`${ring.fill} 100`} transform="rotate(-90 60 60)" opacity={selected && selected !== ring.id ? .35 : 1} />}
          <circle cx="60" cy="60" r={ring.radius} className={styles.target} role="button" tabIndex={0} aria-label={`${ring.label}: ${ring.value}. ${ring.detail}`} aria-pressed={selected === ring.id}
            onPointerEnter={() => setSelected(ring.id)} onPointerLeave={() => setSelected(null)} onFocus={() => setSelected(ring.id)} onBlur={() => setSelected(null)} onClick={() => setSelected(ring.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(ring.id); } if (event.key === "Escape") setSelected(null); }} />
        </g>)}
      </svg>
      <div className={styles.center}><span>Level</span><strong>{current.level}</strong></div>
      {active && <div className={styles.tooltip} role="status"><strong>{active.label} · {active.value}</strong><span>{active.detail}</span></div>}
    </div>
    <div className={styles.legend}>{rings.map(ring => <button key={ring.id} aria-pressed={selected === ring.id} onPointerEnter={() => setSelected(ring.id)} onPointerLeave={() => setSelected(null)} onFocus={() => setSelected(ring.id)} onBlur={() => setSelected(null)} onClick={() => setSelected(ring.id)}>{ring.id === "xp" ? <Lightning size={12} aria-hidden="true" /> : <Trophy size={12} aria-hidden="true" />}<span>{ring.label === "Website XP" ? "XP" : ring.label}<strong>{ring.value}</strong></span></button>)}</div>
  </ProfileGlassCard>;
}
