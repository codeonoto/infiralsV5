"use client";
import {ProfileTooltip} from "./profile-tooltip";
import Image from "next/image";
import styles from "./profile-favorite-badge.module.css";

const colors = ["gold", "silver", "bronze", "purple", "green", "pink"];

export function ProfileFavoriteBadge({ position }: { position: number }) {
  if (position < 1 || position > 6) return null;
  return <ProfileTooltip align="start" trigger={<button type="button" className={styles.badge} aria-label={`Favorite position ${position}`}>
    <Image src={`/assets/profile-design/favorite-badges/${position}-${colors[position - 1]}.png`} alt="" width={40} height={40} />
  </button>}><span className={styles.tooltip}>Favourite #{position}</span></ProfileTooltip>;
}

export function ProfileMobileBadge({ favorite = false }: { favorite?: boolean }) {
  return <ProfileTooltip align="start" trigger={<button type="button" className={styles.mobileBadge} data-favorite={favorite} aria-label="Mobile game"><Image src="/assets/profile-design/mobile-game-badge.png" alt="" width={40} height={40}/></button>}><span className={styles.tooltip}>Mobile game</span></ProfileTooltip>;
}
