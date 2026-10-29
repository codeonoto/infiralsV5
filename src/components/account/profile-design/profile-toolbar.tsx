"use client";

import {notify} from "@/components/ui/site-toaster";
import Image from "next/image";
import type { CSSProperties } from "react";
import { Bell, ShoppingCart } from "@phosphor-icons/react";
import { NotificationBadge, ProfileNotificationBell } from "./profile-notification-bell";
import styles from "./profile-overview.module.css";

export function ProfileToolbar({ title }: { title: string }) {
  return <header className={styles.toolbar}><h1>{title}</h1><ProfileUtilities /></header>;
}

const coinAmountFormat = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 0 });

export function ProfileUtilities({ className = "", coinBalance = 0, decorative = false, navbar = false, appearance, panelStyle }: { className?: string; coinBalance?: number; decorative?: boolean; navbar?: boolean; appearance?: "esports"|"admin"; panelStyle?: CSSProperties }) {
  if (decorative) return <div className={`${styles.utilities} ${className}`}>{!navbar && <span className={styles.utility}><ShoppingCart size={21} /></span>}<span className={`${styles.utility} notification-bell-trigger`}><Bell size={21} /><NotificationBadge decorative /></span><span className={`${styles.utility} ${styles.coins}`} role="img" aria-label={`INF coins: ${coinBalance}`}><strong>{coinAmountFormat.format(coinBalance)}</strong><Image src="/assets/accounts/infirals-coin-carbon-yellow.png" alt="" width={38} height={38} /></span></div>;
  return <div className={`${styles.utilities} ${className}`}>
    {!navbar && <button type="button" className={styles.utility} aria-label="Cart" onClick={()=>notify.info("The INFIRALS Store is coming soon.")}><ShoppingCart size={21} aria-hidden="true"/></button>}
    <ProfileNotificationBell navbar={navbar} appearance={appearance} panelStyle={panelStyle} />
    <span className={`${styles.utility} ${styles.coins}`} role="img" aria-label={`INF coins: ${coinBalance}`} title="INF coins" style={{cursor:"default"}}><strong>{coinAmountFormat.format(coinBalance)}</strong><Image src="/assets/accounts/infirals-coin-carbon-yellow.png" alt="" width={38} height={38}/></span>
  </div>;
}

