"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Crosshair, ClockCounterClockwise, ShieldStar } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { levelThreshold, type MemberProgress } from "@/lib/member-profile/progress.mjs";
import rail from "./profile-social-rail.module.css";
import styles from "./profile-progress.module.css";

function Pager({page,pages,onChange}:{page:number;pages:number;onChange:(page:number)=>void}) {
  return <div className={styles.pager}><span>{page+1} / {pages}</span><button aria-label="Previous page" disabled={page===0} onClick={()=>onChange(page-1)}><ArrowLeft size={15}/></button><button aria-label="Next page" disabled={page>=pages-1} onClick={()=>onChange(page+1)}><ArrowRight size={15}/></button></div>;
}
export function ProfileProgressExtras({progress:p,onMission,mode}:{progress:MemberProgress;onMission:(section:string)=>void;mode:"frame"|"missions"|"history"}) {
  const [eventPage,setEventPage]=useState(0),[missionPage,setMissionPage]=useState(0);
  const events=p.events??[],missions=p.missions??[];
  const eventPages=Math.max(1,Math.ceil(events.length/6)),missionPages=Math.max(1,Math.ceil(missions.length/6));
  const currentEvents=Math.min(eventPage,eventPages-1),currentMissions=Math.min(missionPage,missionPages-1);
  const next=[10,25,50,100].find(level=>level>p.level)??100;
  const finalFrame=p.level>=100,nextLevel=next,frameXP=levelThreshold(nextLevel);
  const tier=nextLevel<25?1:nextLevel<50?2:nextLevel<100?3:4;
  return <>{mode==="frame"&&<ProfileGlassCard className={styles.card}><div className={styles.cardHeading}><h2>{finalFrame?"Your frame":"Next frame"}</h2><ShieldStar size={19} aria-hidden="true"/></div><div className={styles.frameStage}><ShieldStar size={64} weight="duotone" aria-hidden="true"/><div className={`${rail.ownerAvatar} ${styles.framePreview}`}><span className={rail.levelBadge} data-level-tier={tier} style={{position:"relative",left:"auto",bottom:"auto",transform:"none"}}>{finalFrame?p.level:nextLevel}</span></div><strong>{finalFrame?"Latest frame unlocked":"Level "+nextLevel}</strong><span>{finalFrame?"":(nextLevel-p.level)+" levels · "+Math.max(0,frameXP-p.xp).toLocaleString()+" XP"}</span></div><div className={styles.track} role="progressbar" aria-label="Progress to next frame" aria-valuemin={0} aria-valuemax={100} aria-valuenow={finalFrame?100:Math.min(100,Math.round(p.xp/frameXP*100))}><span style={{width:(finalFrame?100:Math.min(100,p.xp/frameXP*100))+"%"}}/></div></ProfileGlassCard>}{mode==="missions"&&<ProfileGlassCard className={styles.card}><div className={styles.cardHeading}><h2>Pending missions</h2><Crosshair size={19} aria-hidden="true"/></div><div className={styles.milestones}>{missions.slice(currentMissions*6,currentMissions*6+6).map(m=><button key={m.id} className={`${styles.subcard} ${styles.missionTile}`} onClick={()=>onMission(m.section)}><span className={styles.achievementIcon}><Crosshair size={18} aria-hidden="true"/></span><div><strong>{m.title}</strong><small>+{m.xp} XP</small></div></button>)}{!missions.length&&<div className={styles.journeyEmpty}><Check size={28} aria-hidden="true"/>All setup missions complete</div>}</div><Pager page={currentMissions} pages={missionPages} onChange={setMissionPage}/></ProfileGlassCard>}{mode==="history"&&<ProfileGlassCard className={styles.card}><div className={styles.cardHeading}><h2>XP history</h2><ClockCounterClockwise size={19} aria-hidden="true"/></div><div className={styles.milestones}>{events.slice(currentEvents*6,currentEvents*6+6).map((e,i)=><div className={styles.subcard} key={currentEvents*6+i}><span className={styles.achievementIcon}><ClockCounterClockwise size={18} aria-hidden="true"/></span><div><strong>{e.title} · +{e.xp} XP</strong><small>{new Date(e.at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})} IST</small></div></div>)}{!events.length&&<div className={styles.journeyEmpty}>No XP earned yet</div>}</div><Pager page={currentEvents} pages={eventPages} onChange={setEventPage}/></ProfileGlassCard>}</>;
}
