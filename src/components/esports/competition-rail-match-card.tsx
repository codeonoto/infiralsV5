import { type CSSProperties, type ReactNode } from "react";
import { CalendarBlankIcon, ClockIcon, FlagCheckeredIcon } from "@phosphor-icons/react";
import { formatEsportsDate, formatEsportsTime } from "@/lib/esports/date-time";
import { matchMapArtwork } from "@/lib/esports/match-map-artwork";
import type { GameId } from "@/lib/esports/types";
import { matchCardTitle, MatchMapOverlay, MatchWinnerBadge } from "./competition-match-card-parts";
import { competitionValue } from "./competition-presentation";
import live from "./bgmi-live-feed.module.css";
import styles from "./battle-royale-live-feed.module.css";

export function CompetitionRailMatchCard({
  game, label, map, number, status, date, team, winner, liveNow, points, onOpen, openLabel,
  variant = "rail",
}: {
  game: GameId; label:string; map?:string; number?:number; status:string; date?:string | null;
  team?:ReactNode; winner?:boolean; liveNow?:boolean; points?:{ total?:number | null; finish?:number | null };
  onOpen:()=>void; openLabel:string; variant?:"rail" | "stage";
}) {
  const parsed = matchCardTitle(label);
  const title = map ?? parsed.title;
  const matchNumber = number ?? parsed.number;
  const artwork = matchMapArtwork(game,title);
  const stage = variant === "stage";
  const timed = date?.includes("T");
  const Card = stage ? "article" : "li";
  return <Card className={styles.matchCard} data-variant={stage ? "stage" : undefined}
    data-live={liveNow || undefined} data-map-artwork={artwork ? "" : undefined} data-map-game={artwork ? game : undefined}
    style={artwork ? { "--map-tint":artwork.tint, "--map-focus":artwork.focus } as CSSProperties : undefined} aria-label={label}>
    {artwork && <MatchMapOverlay art={artwork}/>}
    <div className={styles.mapBand}>
      <div className={styles.mapLabel}>
        <span className={styles.matchNumber}>{matchNumber != null && matchNumber !== ""
          ? String(matchNumber).padStart(2,"0") : <FlagCheckeredIcon size={16} aria-hidden="true"/>}</span>
        <strong>{title}</strong>
      </div>
      {winner ? <MatchWinnerBadge className={styles.matchStatus} booyah={game === "ffmax"}/> : <span className={styles.matchStatus}>
        {liveNow && <span className={live.nextDot} aria-hidden="true"/>}{status}
      </span>}
    </div>
    <div className={styles.matchDetails}>
      {team ? <div className={styles.winnerTeam}>{team}</div>
        : stage && date ? <time dateTime={date} className={styles.railSchedule}>
          <span><CalendarBlankIcon size={14} aria-hidden="true"/>{formatEsportsDate(date)}</span>
          {timed && <span><ClockIcon size={14} aria-hidden="true"/>{formatEsportsTime(date)}</span>}
        </time> : date ? <time dateTime={date}>{formatEsportsDate(date)}</time> : null}
    </div>
    {points && <dl className={styles.matchMetrics}>
      <div><dt>Match Points</dt><dd>{competitionValue(points.total)}</dd></div>
      <div><dt>Finish Points</dt><dd>{competitionValue(points.finish)}</dd></div>
    </dl>}
    <button type="button" className={styles.scorecardTrigger} aria-haspopup="dialog" aria-label={openLabel} onClick={onOpen}/>
  </Card>;
}
