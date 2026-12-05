import Image from "next/image";
import { LightningIcon, MedalIcon, ShieldIcon } from "@phosphor-icons/react/dist/ssr";
import type { EventCardFinish } from "@/lib/esports/competition";
import { TrophyImage } from "./trophy-image";
import s from "./completed-event-list.module.css";

const placeLabels: Record<number, string> = { 1: "Winner", 2: "Runner-up", 3: "Third place" };

export function EventFinishBadge({ rank, smashWinner, className }: { rank: number; smashWinner?: boolean; className?: string }) {
  const label = smashWinner ? "Smash winner" : placeLabels[rank];
  if (!label) return null;
  return <span className={className ? `${s.podiumLabel} ${className}` : s.podiumLabel} data-smash-winner={smashWinner || undefined}>
    {smashWinner ? <LightningIcon weight="fill" size={15} aria-hidden="true"/>
      : rank === 1 ? <TrophyImage size={17}/> : <MedalIcon size={15} weight="duotone" aria-hidden="true"/>}
    {label}
  </span>;
}

export function EventCardPodium({ rows }: { rows: EventCardFinish[] }) {
  if (!rows.length) return null;

  return <ol className={s.podium} aria-label="Top three teams" role="list">
    {rows.map(({ teamId, rank, name, points, logoSrc, logoBackground, smashWinner }) => (
      <li key={teamId} value={rank} data-winner={rank === 1 || undefined} data-smash-winner={smashWinner || undefined}>
        <span className={s.podiumRank} aria-hidden="true">{String(rank).padStart(2,"0")}</span>
        <span className={s.logo} style={logoSrc && logoBackground ? { background: logoBackground } : undefined} aria-hidden="true">
          {logoSrc ? <Image src={logoSrc} alt="" width={40} height={40} unoptimized /> : <ShieldIcon size={18} />}
        </span>
        <span className={s.podiumTeam}>
          <EventFinishBadge rank={rank} smashWinner={smashWinner}/>
          <strong>{name}</strong>
        </span>
        {points !== undefined && <b className={s.podiumPoints}>{points}<small>pts</small></b>}
      </li>
    ))}
  </ol>;
}
