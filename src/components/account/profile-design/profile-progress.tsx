"use client";
import { useEffect, useState } from "react";
import { Check, Gift, Lightning, LockSimple, Trophy, Fire, Star, ArrowUpRight, Crosshair, ClockCounterClockwise } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { levelProgress, levelRequirement, type MemberProgress } from "@/lib/member-profile/progress.mjs";
import { ProfileProgressExtras } from "./profile-progress-journey";
import styles from "./profile-progress.module.css";

export function ProfileProgress({progress,busy,onClaim,onMission}:{progress:MemberProgress;busy:boolean;onClaim:()=>Promise<unknown>;onMission:(section:string)=>void}) {
 const p={...progress,...levelProgress(progress.xp)};
 const required=levelRequirement(p.level), earned=required-p.remaining;
 const [tab,setTab]=useState<"milestones"|"sources"|"missions"|"history">("milestones");
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer);},[]);
 const expired=now>=new Date(p.nextReset).getTime();
 const claimed=p.claimed&&!expired;

 const max=Math.max(50,...p.history.map(day=>day.xp));
 const unlocked=p.achievements.filter(item=>item.unlocked).length;
 return <section className={styles.section} aria-labelledby="progress-title">
  <header className={styles.pageHeading}><div><h1 id="progress-title">Progress</h1></div></header>
  <div className={styles.grid}>
   <ProfileGlassCard className={`${styles.card} ${styles.xpCard}`}><div className={styles.cardHeading}><h2>INFIRALS XP</h2><Lightning size={19} aria-hidden="true" /></div>
    <div className={styles.hero}><div className={styles.orb}><Star className={styles.orbStar} size={20} weight="fill" aria-hidden="true"/><small>LVL</small><strong>{p.level}</strong></div><div><small>TOTAL XP</small><strong className={styles.total}>{p.xp.toLocaleString()} <small>XP</small></strong></div></div>
    <div className={styles.labels}><span>Level {p.level}</span><span>{earned.toLocaleString()} / {required.toLocaleString()} XP</span></div><div className={styles.track} role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={required} aria-valuenow={earned}><span style={{width:p.fill+"%"}} /></div>
    <div className={styles.stats}><div><Lightning size={17} weight="fill" aria-hidden="true"/><strong>{p.rewards}</strong><small>XP rewards</small></div><div><Trophy size={17} weight="fill" aria-hidden="true"/><strong>{unlocked} / {p.achievements.length}</strong><small>Achievements</small></div><div><Fire size={17} weight="fill" aria-hidden="true"/><strong>{p.claims}</strong><small>Check-ins</small></div></div>
   </ProfileGlassCard>
   <ProfileProgressExtras progress={p} onMission={onMission} mode="frame"/>
   <ProfileGlassCard className={`${styles.card} ${styles.dailyCard}`}><div className={styles.cardHeading}><h2>Daily check-in</h2><Gift size={19} aria-hidden="true" /></div><div className={styles.claimHero}><strong>+50 <small>XP</small></strong><span><span className={styles.fire} aria-hidden="true">🔥</span>{p.streak} day streak</span></div><div className={styles.week}>{Array.from({length:7},(_,i)=><div key={i} data-done={i<Math.min(7,p.streak)}><span>{i<Math.min(7,p.streak)?<Check size={15} aria-label="Claimed" />:i+1}</span><small>Day {i+1}</small></div>)}</div><button className={styles.claim} disabled={busy||claimed} onClick={()=>{void onClaim().catch(()=>{});}}><span>{busy?"Saving…":claimed?"Claimed today":"Claim 50 XP"}</span>{claimed?<Check size={19} weight="bold" aria-hidden="true"/>:<ArrowUpRight size={19} weight="bold" aria-hidden="true"/>}</button></ProfileGlassCard>
   <ProfileGlassCard className={`${styles.card} ${styles.activityCard}`}><div className={styles.cardHeading}><h2>XP activity</h2><span className={styles.period}>7 days</span></div><div className={styles.graph} role="img" aria-label={p.history.map(day=>day.label+": "+day.xp+" XP").join(", ")}>{p.history.map(day=><div key={day.label}><small>{day.xp}</small><div className={styles.bar}><span style={{height:(day.xp/max*100)+"%"}} /></div><small>{day.label}</small></div>)}</div></ProfileGlassCard>
   <ProfileGlassCard className={`${styles.card} ${styles.detailCard}`}><div className={styles.cardHeading}><h2>{tab==="milestones"?"Achievements":tab==="sources"?"XP sources":tab==="missions"?"Pending missions":"XP history"}</h2><div className={styles.tabs}><button aria-pressed={tab==="milestones"} onClick={()=>setTab("milestones")} aria-label="Show achievements"><Trophy size={15} aria-hidden="true"/><span>Badges</span></button><button aria-pressed={tab==="sources"} onClick={()=>setTab("sources")} aria-label="Show XP sources"><Lightning size={15} aria-hidden="true"/><span>XP</span></button><button aria-pressed={tab==="missions"} onClick={()=>setTab("missions")}><Crosshair size={15} aria-hidden="true"/><span>Missions</span></button><button aria-pressed={tab==="history"} onClick={()=>setTab("history")}><ClockCounterClockwise size={15} aria-hidden="true"/><span>History</span></button></div></div>{tab==="missions"||tab==="history"?<div className={styles.embedded}><ProfileProgressExtras progress={p} onMission={onMission} mode={tab}/></div>:<div className={styles.milestones}>{tab==="milestones"?p.achievements.map(a=><div className={styles.subcard} data-unlocked={a.unlocked} key={a.id} title={a.detail}><span className={styles.achievementIcon}>{a.unlocked?<Trophy size={18} aria-hidden="true"/>:<LockSimple size={18} aria-hidden="true"/>}</span><div><strong>{a.title}</strong><small>{a.unlocked?"Unlocked":"Locked"}</small></div></div>):Object.entries(p.categories).map(([category,xp])=><div className={styles.subcard} key={category}><span className={styles.achievementIcon}><Lightning size={18} aria-hidden="true"/></span><div><strong className={styles.sourceTitle}>{category}</strong><small>{xp.toLocaleString()} XP</small></div></div>)}</div>}</ProfileGlassCard>
   <ProfileGlassCard className={styles.rewards}><div className={styles.cardHeading}><h2>Level rewards</h2><Gift size={18} aria-hidden="true" /></div><div className={styles.rewardStage}><div className={styles.path} aria-hidden="true"><svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="M80 38 C160 38 160 70 250 70 S330 25 415 25 S500 70 580 70 S660 25 750 25 S830 58 920 58" /></svg>{[10,20,40,60,80,100].map(level=><div key={level}><span className={styles.node}><Gift size={22}/></span><strong>Level {level}</strong></div>)}</div><span className={styles.coming}><LockSimple size={16} aria-hidden="true"/>Coming soon</span></div></ProfileGlassCard>
  </div>
 </section>;
}
