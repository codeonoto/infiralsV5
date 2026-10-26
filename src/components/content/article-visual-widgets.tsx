import Image from "next/image";
import type { CSSProperties } from "react";
import { ArrowRightIcon, ChartLineUpIcon, CrosshairIcon, ShieldCheckIcon, SwordIcon, CopyIcon, HardDrivesIcon, FlaskIcon, ClockIcon, CheckCircleIcon, LockKeyIcon, HeartIcon } from "@phosphor-icons/react/dist/ssr";
import s from "./rupesh-news-details.module.css";

export function HealthComparison() {
  return <section className={s.healthPanel} aria-label="UAV health change">
    <div className={s.healthHeading}><span>UAV health</span><strong>150 HP at launch</strong></div>
    <div className={s.healthBar} role="img" aria-label="100 HP in the beta, plus 50 HP at launch, for a total of 150 HP. Each segment represents 25 HP.">{Array.from({length:6},(_,index)=><span key={index} className={index < 4 ? s.healthBase : s.healthAdded} aria-hidden="true" style={{"--segment":index} as CSSProperties} />)}</div>
    <div className={s.healthLegend}><span><HeartIcon size={18} weight="fill" aria-hidden="true" /><strong>100 HP</strong><small>beta</small></span><span className={s.healthGain}><strong>+50 HP</strong><small>at launch</small></span></div>
  </section>;
}
export function Milestones({ backup = false }: { backup?: boolean }) {
  const steps = backup ? [{top:"01",label:"Back up",text:"Keep a separate saved copy.",Icon:HardDrivesIcon},{top:"02",label:"Isolate",text:"Use a new world or disposable copy.",Icon:CopyIcon},{top:"03",label:"Test",text:"Record the edition and version.",Icon:FlaskIcon}] : [{top:"13 OCT",label:"Act VI",text:"Patch notes published.",Icon:CheckCircleIcon},{top:"18 OCT",label:"Hush reveal",text:"Official trailer listed.",Icon:CheckCircleIcon},{top:"UPCOMING",label:"Live release",text:"Timing unconfirmed in the reviewed listing.",Icon:ClockIcon}];
  return <ol className={s.route}>{steps.map(({top,label,text,Icon},index) => <li key={label} className={s.step} style={{"--step":index} as CSSProperties}><div className={s.stepTop}><span>{top}</span><Icon size={19} aria-hidden="true" /></div><strong>{label}</strong><p>{text}</p><span className={s.stepArrow} aria-hidden="true"><ArrowRightIcon size={19} /></span></li>)}</ol>;
}
export function RatingSignals() {
  return <><div className={s.signals}>{[{label:"Overall win rate",Icon:ChartLineUpIcon},{label:"Attacker win rate",Icon:SwordIcon},{label:"Defender win rate",Icon:ShieldCheckIcon},{label:"Performance Score",Icon:CrosshairIcon}].map(({label,Icon}) => <div className={s.signal} key={label}><span className={s.signalIcon}><Icon size={23} aria-hidden="true" /></span><span>{label}</span></div>)}</div><div className={s.rating}><div className={s.ratingMetric}><span>Map rating</span><strong>0–500</strong><small>Numeric range</small></div><div className={s.ratingMetric}><span>Letter grade</span><strong>C–S</strong><small>Grade range</small></div></div><p className={s.ratingPrivacy}><LockKeyIcon size={16} aria-hidden="true" />Your map rating is private.</p></>;
}
export function MapRotation() {
  return <Image className={s.rotationPoster} src="/assets/news/valorant-patch-13-08/map-rotation.webp" width={1122} height={1402} alt="VALORANT Patch 13.08 competitive rotation: Ascent and Split leave; Bind and Corrode enter. Map screenshots arranged in an INFIRALS editorial poster." loading="lazy" unoptimized />;
}
