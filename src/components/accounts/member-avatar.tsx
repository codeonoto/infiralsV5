"use client";

import Image from "next/image";
import { useState } from "react";
import { defaultProfileAvatar } from "@/lib/profile-avatar.mjs";
import styles from "./member-avatar.module.css";

export function MemberAvatar({ username, avatar, fallback, className, size = 48, alt = "", showBadge = false }: { username: string; avatar?: string; fallback?: string; className?: string; size?: number; alt?: string; showBadge?: boolean }) {
  const [retried,setRetried]=useState<string|null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const defaultURL = fallback || defaultProfileAvatar(username);
  const source = avatar && avatar !== failed ? avatar : defaultURL;
  const photo = avatar && avatar===failed && !avatar.includes("/assets/accounts/block-avatars/") ? <span className={showBadge?styles.photo:className} role={alt?"img":undefined} aria-label={alt||undefined} aria-hidden={!alt||undefined} style={{width:size,height:size,display:"grid",placeItems:"center",borderRadius:"50%",background:"var(--profile-control-bg,#eee9d8)",color:"var(--profile-text-color,#30372a)",fontFamily:"Arial,Helvetica,sans-serif"}}>{username.trim().slice(0,2).toUpperCase()}</span> : <Image key={`${source}:${retried===source}`} className={showBadge ? styles.photo : className} src={source} width={size} height={size} alt={alt} unoptimized onError={() => { if (source !== defaultURL) {if(retried!==source)setRetried(source);else setFailed(source);} }} />;
  return showBadge ? <span className={`${className ?? ""} ${styles.avatar}`}>{photo}<span className={styles.badge}>Soon</span></span> : photo;
}
