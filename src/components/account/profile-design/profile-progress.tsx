"use client";

import { ArrowCounterClockwise, ArrowRight, Check, CheckCircle, Gift, Lightning, ListChecks, LockSimple, Sparkle, Trophy } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import styles from "./profile-progress.module.css";

import { websiteTasks as tasks, websiteLevels as levels, getWebsiteProgress } from "./profile-website-progress-model";

export function ProfileProgress({ completed, onCompletedChange }: { completed: string[]; onCompletedChange: (ids: string[]) => void }) {
  const { xp, current, next, fill } = getWebsiteProgress(completed);
  const completedCount = tasks.filter(task => completed.includes(task.id)).length;
  const achievements = [
    { title: "First step", detail: "Complete your first task.", unlocked: completedCount >= 1, Icon: CheckCircle },
    { title: "Moving up", detail: "Reach level 2.", unlocked: current.level >= 2, Icon: Lightning },
    { title: "All checked", detail: "Complete every preview task.", unlocked: completedCount === tasks.length, Icon: ListChecks },
  ];
  return <section className={styles.section} aria-labelledby="member-progress-title">
    <header className={styles.pageHeading}><div><h1 id="member-progress-title">Progress</h1><p>Website XP, achievements and your next unlock.</p></div><span className={styles.previewLabel}>Design preview</span></header>
    <div className={styles.grid}>
      <ProfileGlassCard className={`${styles.card} ${styles.xpCard}`} aria-labelledby="website-xp-title">
        <div className={styles.cardHeading}><h2 id="website-xp-title">Website XP</h2><Lightning size={19} weight="duotone" aria-hidden="true" /></div>
        <div className={styles.xpHero}><div className={styles.levelOrb}><span>Level</span><strong>{current.level}</strong></div><div className={styles.xpTotal}><span>Total XP</span><strong>{xp}<small> XP</small></strong><span>{next ? `${next.threshold - xp} XP to level ${next.level}` : "All preview levels unlocked"}</span></div></div>
        <div className={styles.progressLabels}><span>Level {current.level}</span><span>{next ? `Level ${next.level}` : "Complete"}</span></div>
        <div className={styles.xpTrack} role="progressbar" aria-label="XP towards the next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fill)} aria-valuetext={`${xp} total XP, level ${current.level}`}><span style={{ width: `${fill}%` }} /></div>
        <div className={styles.xpFooter}><span><Sparkle size={14} aria-hidden="true" />Earn XP through website tasks</span><button onClick={() => onCompletedChange([])} disabled={!completedCount}><ArrowCounterClockwise size={14} aria-hidden="true" />Reset preview</button></div>
        <p className={styles.note} role="status">{completedCount ? `${completedCount} of ${tasks.length} preview tasks completed. ${xp} preview XP earned.` : "Complete a preview task to see XP and level unlocks."}</p>
      </ProfileGlassCard>
      <ProfileGlassCard className={styles.card} aria-labelledby="achievements-title">
        <div className={styles.cardHeading}><h2 id="achievements-title">Achievements</h2><span>{achievements.filter(item => item.unlocked).length} / {achievements.length}</span></div>
        <div className={styles.achievementRows}>{achievements.map(({ title, detail, unlocked, Icon }) => <div className={styles.achievement} data-unlocked={unlocked} key={title}><span className={styles.achievementIcon}><Icon size={25} weight={unlocked ? "fill" : "regular"} aria-hidden="true" /></span><div><strong>{title}</strong><p>{detail}</p></div>{unlocked ? <Check size={16} aria-label="Unlocked in preview" /> : <LockSimple size={16} aria-label="Locked" />}</div>)}</div>
        <p className={styles.note}><Trophy size={13} aria-hidden="true" />Milestones unlock as you progress.</p>
      </ProfileGlassCard>
      <ProfileGlassCard className={styles.card} aria-labelledby="progress-tasks-title">
        <div className={styles.cardHeading}><h2 id="progress-tasks-title">Tasks</h2><ListChecks size={19} aria-hidden="true" /></div>
        <div className={styles.taskRows}>{tasks.map(task => { const done = completed.includes(task.id); return <div className={styles.task} key={task.id} data-complete={done}><span className={styles.taskIcon}>{done ? <CheckCircle size={22} weight="fill" aria-hidden="true" /> : <span />}</span><div><strong>{task.title}</strong><p>{task.detail}</p></div><div className={styles.taskAction}><span>+{task.xp} XP</span><button disabled={done} onClick={() => onCompletedChange(completed.includes(task.id) ? completed : [...completed, task.id])}>{done ? "Completed" : "Preview completion"}{!done && <ArrowRight size={12} aria-hidden="true" />}</button></div></div>; })}</div>
      </ProfileGlassCard>
      <ProfileGlassCard className={styles.card} aria-labelledby="level-perks-title">
        <div className={styles.cardHeading}><h2 id="level-perks-title">Levels &amp; perks</h2><Gift size={19} aria-hidden="true" /></div>
        <div className={styles.perkRows}>{levels.map(level => { const unlocked = xp >= level.threshold; return <div className={styles.perk} key={level.level} data-unlocked={unlocked}><span className={styles.levelChip}>{level.level}</span><div><strong>{level.perk}</strong><p>{level.detail}</p></div><span className={styles.perkStatus}>{unlocked ? <CheckCircle size={15} aria-hidden="true" /> : <LockSimple size={14} aria-hidden="true" />}{unlocked ? "Unlocked" : `${level.threshold} XP`}</span></div>; })}</div>
        <p className={styles.note}>Preview thresholds and proposed perks. Real rewards are not connected.</p>
      </ProfileGlassCard>
    </div>
  </section>;
}
