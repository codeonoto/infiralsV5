"use client";

import Image from "next/image";
import { useState } from "react";
import { defaultProfileAvatar } from "@/lib/profile-avatar.mjs";
import styles from "./member-avatar.module.css";

export function MemberAvatar({ username, avatar, fallback, className, size = 48, alt = "", showBadge = false }: { username: string; avatar?: string; fallback?: string; className?: string; size?: number; alt?: string; showBadge?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const defaultURL = fallback || defaultProfileAvatar(username);
  const source = avatar && avatar !== failed ? avatar : defaultURL;
  const photo = <Image className={showBadge ? styles.photo : className} src={source} width={size} height={size} alt={alt} unoptimized onError={() => { if (source !== defaultURL) setFailed(source); }} />;
  return showBadge ? <span className={`${className ?? ""} ${styles.avatar}`}>{photo}<span className={styles.badge}>Soon</span></span> : photo;
}
