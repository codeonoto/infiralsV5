import Image from "next/image";
import { type CSSProperties } from "react";
import { EsportsWinMark } from "./esports-win-mark";
import type { matchMapArtwork } from "@/lib/esports/match-map-artwork";
import styles from "./battle-royale-live-feed.module.css";

export function matchCardTitle(label: string) {
  const match = label.match(/(?:^| · )(?:Match|Game) (\d+) · (.+)$/i);
  return { title: match?.[2] ?? label, number: match?.[1] };
}

export function MatchMapOverlay({ art, className = styles.mapArt }: {
  art: NonNullable<ReturnType<typeof matchMapArtwork>>; className?: string;
}) {
  return <span className={className} aria-hidden="true"
    style={{ "--map-tint": art.tint, "--map-focus": art.focus } as CSSProperties}>
    <Image src={art.src} alt="" fill unoptimized/>
  </span>;
}

export function MatchWinnerBadge({ booyah, className }: { booyah: boolean; className?: string }) {
  return <span className={className ? `${styles.winnerBadge} ${className}` : styles.winnerBadge}>
    <EsportsWinMark booyah={booyah}/>Winner
  </span>;
}
