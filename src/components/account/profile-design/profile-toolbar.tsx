"use client";

import Link from "next/link";
import Image from "next/image";
import { Popover } from "radix-ui";
import { Bell, ShoppingCart, X } from "@phosphor-icons/react";
import { NotificationBadge, ProfileNotificationBell } from "./profile-notification-bell";
import styles from "./profile-overview.module.css";

export function ProfileToolbar({ title }: { title: string }) {
  return <header className={styles.toolbar}><h1>{title}</h1><ProfileUtilities /></header>;
}

const coinAmountFormat = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 0 });

export function ProfileUtilities({ className = "", coinBalance = 0, decorative = false, navbar = false }: { className?: string; coinBalance?: number; decorative?: boolean; navbar?: boolean }) {
  if (decorative) return <div className={`${styles.utilities} ${className}`}>{!navbar && <span className={styles.utility}><ShoppingCart size={21} /></span>}<span className={`${styles.utility} notification-bell-trigger`}><Bell size={21} /><NotificationBadge decorative /></span><span className={`${styles.utility} ${styles.coins}`}><strong>{coinAmountFormat.format(coinBalance)}</strong><Image src="/assets/accounts/infirals-coin-carbon-yellow.png" alt="" width={38} height={38} /></span></div>;
  return <div className={`${styles.utilities} ${className}`}>
    {!navbar && <Popover.Root><Popover.Trigger className={styles.utility} aria-label="Open cart"><ShoppingCart size={21} aria-hidden="true" /></Popover.Trigger><Popover.Portal><Popover.Content className={styles.utilityPanel} side="bottom" align="end" sideOffset={12} collisionPadding={12} aria-label="Cart"><div className={styles.panelHeading}><h2>Your cart</h2><Popover.Close aria-label="Close cart"><X size={18} aria-hidden="true" /></Popover.Close></div><p>The INFIRALS Store is coming soon.</p><Link href="/store">Visit Store</Link></Popover.Content></Popover.Portal></Popover.Root>}
    <ProfileNotificationBell navbar={navbar} />
    <Popover.Root><Popover.Trigger className={`${styles.utility} ${styles.coins}`} aria-label={`INF coins: ${coinBalance}`}><strong>{coinAmountFormat.format(coinBalance)}</strong><Image src="/assets/accounts/infirals-coin-carbon-yellow.png" alt="" width={38} height={38} /></Popover.Trigger><Popover.Portal><Popover.Content className={styles.utilityPanel} side="bottom" align="end" sideOffset={12} collisionPadding={12} aria-label="INF coins"><div className={styles.panelHeading}><h2>INF coins</h2><Popover.Close aria-label="Close INF coins"><X size={18} aria-hidden="true" /></Popover.Close></div><p>{coinBalance.toLocaleString("en")} INF</p><small>Coins will be available when rewards launch.</small></Popover.Content></Popover.Portal></Popover.Root>
  </div>;
}

