"use client";
import styles from "./profile-my-games.module.css";
import {ProfileTooltip} from "./profile-tooltip";
import {ProfileGlassCard} from "@/components/ui/profile-glass-card";
import fields from "./profile-public-profile.module.css";

export function ProfileGameDescription({text}:{text:string}) {
  if(!text)return null;
  return <ProfileTooltip align="start" trigger={<button type="button" className={`${styles.gameDescription} ${styles.descriptionText}`} aria-label={text}>{text}</button>}><ProfileGlassCard className={fields.dobTooltip}><p className={styles.descriptionTooltipText}>{text}</p></ProfileGlassCard></ProfileTooltip>;
}
