"use client";

import {categoryRadarStatistics,libraryStatistics,metricRingFill} from "@/lib/member-profile/library-statistics.mjs";
import { radarLayout, radarPlaytimeFraction } from "@/lib/member-profile/radar-layout.mjs";
import { ProfileGameDescription } from "./profile-game-description";
import { ProfileGameCategories } from "./profile-game-categories";
import { recordUsesRank } from "../../../lib/member-profile/game-rank-system.mjs";
import { gameLibraryGroup } from "./profile-game-stat-kind";
import { useId, useState } from "react";
import {ProfileGameImage} from "./profile-game-image";
import { ArrowUpRight, GameController, Heart, LinkSimple, PencilSimple, Trash, SquaresFour, DeviceMobile, Clock, ChartBar, CheckCircle } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import {isMobileGame} from "@/lib/member-profile/mobile-games.mjs";
import { ProfileMobileBadge, ProfileFavoriteBadge } from "./profile-favorite-badge";
import { ProfileEmptyContent } from "./profile-panel-states";
import { ProfileRankBadge } from "./profile-rank-badge";
import { gameRanks, libraryGame, type LibraryGame, type LibraryRecord } from "./profile-games-model";
import styles from "./profile-my-games.module.css";
const numberFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const statsNumberFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const compactHoursFormat = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const categories = ["FPS", "AAA", "Souls", "Arcade", "MOBA", "Sports"];

export function ProfileSuggestedGameCard({ game }: { game: LibraryGame }) {
  return <ProfileGlassCard className={`${styles.tile} ${styles.suggestedTile}`} aria-label={`${game.name}, suggested game`}>
    <div className={styles.gameVisual}><ProfileGameImage className={styles.gameIcon} game={game} size={220} decorative={false} /></div>
    <div className={styles.gameInfo}><div className={styles.gameIdentity}>
      <h2 title={game.name}>{game.name}</h2>
      <ProfileGameCategories game={game} />
      <ProfileGameDescription text={game.description || game.genre}/>
    </div></div>
    <a className={styles.storeAction} href={game.storeUrl} target="_blank" rel="noopener noreferrer" aria-label={`${game.isFree ? "Download" : "Purchase"} ${game.name}`}>{game.isFree ? "Download" : "Purchase"}<ArrowUpRight size={13} aria-hidden="true" /></a>
  </ProfileGlassCard>;
}
function CircularMetric({ label, value, text, accessible, milestone = false }: { label: string; value: number | null; text: string; accessible: string; milestone?: boolean }) {
  const gradientId = useId();
  const fill = Math.max(0, Math.min(100, value ?? 0));
  return <div className={styles.circularMetric} data-milestone={milestone}><div className={styles.metricCircle} role="img" aria-label={accessible} title={accessible}><svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><stop stopColor={milestone ? "#5865df" : "var(--profile-accent,#869653)"} /><stop offset=".65" stopColor={milestone ? "#b882ff" : "#b7b368"} /><stop offset="1" stopColor={milestone ? "#8750ca" : "#d6bd65"} /></linearGradient></defs><circle className={styles.metricTrack} cx="24" cy="24" r="18" /><circle className={styles.metricFill} cx="24" cy="24" r="18" pathLength="100" stroke={"url(#" + gradientId + ")"} strokeDasharray={fill + " 100"} transform="rotate(-90 24 24)" /></svg><strong>{text}</strong></div><span>{label}</span></div>;
}

export function CategoryRadar({ records }: { records: LibraryRecord[] }) {
  const [hovered, setHovered] = useState<"games" | "hours" | null>(null);
  const totals = categoryRadarStatistics(records, libraryGame) as { category: string; games: number; hours: number }[];
  const activeCategories = totals.map(total => total.category);
  const axes = [...activeCategories, ...categories.filter(category => !activeCategories.includes(category))].slice(0, Math.max(6, activeCategories.length));
  const counts = axes.map(category => totals.find(total => total.category === category)?.games ?? 0);
  const hours = axes.map(category => totals.find(total => total.category === category)?.hours ?? 0);
  const { width, height, center, radius, labels, point } = radarLayout(axes.length);
  function polygon(radius: number) { return axes.map((_, index) => { const p = point(index, radius); return p.x + "," + p.y; }).join(" "); }
  function values(items: number[], playtime = false) { return items.map((value, index) => { const fraction = playtime ? radarPlaytimeFraction(value) : value / Math.max(1, ...items); const p = point(index, fraction * radius); return p.x + "," + p.y; }).join(" "); }
  return <><svg className={styles.radar} data-category-radar viewBox={`0 0 ${width} ${height}`} role="img" aria-label={axes.map((category, index) => category + ": " + counts[index] + " games, " + hours[index] + " hours").join(", ") + ". Playtime scale: 0 to 200 hours per category; values above 200 hours fill the axis."} onMouseLeave={() => setHovered(null)}>
    {[.25, .5, .75, 1].map(level => <polygon key={level} points={polygon(radius * level)} className={styles.radarGrid} />)}
    {labels.map(label => <g key={axes[label.index]}><line x1={center.x} y1={center.y} x2={label.edge.x} y2={label.edge.y} className={styles.radarGrid} /><polyline points={`${label.edge.x},${label.edge.y} ${label.right ? 239 : 81},${label.y} ${label.right ? 244 : 76},${label.y}`} className={styles.radarGuide} /><text x={label.x} y={label.y} textAnchor={label.right ? "start" : "end"} dominantBaseline="middle">{axes[label.index]}<title>{`${axes[label.index]}: ${counts[label.index]} games, ${hours[label.index]} hours`}</title></text></g>)}
    <polygon points={values(counts)} className={styles.radarArea} opacity={hovered === "hours" ? .12 : 1} onMouseEnter={() => setHovered("games")}></polygon>
    <polygon points={values(hours,true)} className={styles.radarHours} opacity={hovered === "games" ? .12 : 1} onMouseEnter={() => setHovered("hours")}></polygon>
  </svg><div className={styles.radarLegend}>{(["games", "hours"] as const).map(metric => <button key={metric} data-metric={metric} onMouseEnter={() => setHovered(metric)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(metric)} onBlur={() => setHovered(null)}><span />{metric === "games" ? "Games" : "Playtime"}</button>)}</div></>;
}

export function ProfileLibraryGameCard({ record, position, onEdit, onFavorite, onRemove, visitor = false }: { record: LibraryRecord; maxHours: number; position?: number; onEdit?: () => void; onFavorite?: () => void; onRemove?: () => void; visitor?: boolean }) {
 const game = libraryGame(record); if (!game) return null;
 return <ProfileGlassCard className={styles.tile} data-library-game-card data-visitor={visitor} data-mobile={isMobileGame(game)} data-favorite={Boolean(position)} aria-label={`${game.name}, ${record.source === "steam" ? "Steam-imported" : "self-reported"} statistics`}>

          {position && <ProfileFavoriteBadge position={position} />}{isMobileGame(game) && <ProfileMobileBadge favorite={Boolean(position)} />}<div className={styles.gameVisual}><ProfileGameImage className={styles.gameIcon} game={game} size={220} decorative={false} /></div><div className={styles.gameInfo}><div className={styles.gameHeading}><div className={styles.gameIdentity}><h2 title={game.name}>{game.name}</h2><ProfileGameCategories game={game} />{record.username ? <span className={styles.gamertag} title={record.username}>{record.username}</span> : <ProfileGameDescription text={game.description || game.genre}/>}{onEdit && <div className={styles.tileActions}>{onFavorite && <button aria-label={`Favorite ${game.name}`} aria-pressed={Boolean(record.favorite)} onClick={onFavorite}><Heart size={15} weight={record.favorite ? "fill" : "regular"} aria-hidden="true" /></button>}<button aria-label={`Edit ${game.name}`} onClick={onEdit}><PencilSimple size={13} aria-hidden="true" /></button>{onRemove && <button aria-label={`Remove ${game.name}`} onClick={onRemove}><Trash size={13} aria-hidden="true" /></button>}</div>}</div></div>
          </div><div className={styles.cardMetrics}><CircularMetric milestone={(record.hours ?? 0) >= 1000} label="Playtime" value={metricRingFill(record.hours,"hours")} text={record.hours === null ? "—" : (record.hours >= 1000 ? compactHoursFormat : numberFormat).format(record.hours) + "h"} accessible={record.hours === null ? visitor ? "Playtime not set" : "Playtime awaiting account sync" : numberFormat.format(record.hours) + " hours; playtime ring full at 900 hours"} />{recordUsesRank(record, game) ? <div className={styles.cardRank}>{record.mode === "linked" ? <LinkSimple size={32} aria-hidden="true" /> : <ProfileRankBadge game={game} rank={record.rank || (visitor ? "Rank not set" : "Unranked")} size={32} />}<span title={record.mode === "linked" ? (record.source === "steam" ? "Competitive rank is not provided by Steam" : "Awaiting account sync") : record.rank || (visitor ? "Rank not set" : "Unranked")}>{record.mode === "linked" ? (record.source === "steam" ? "Rank unavailable" : "Awaiting sync") : record.rank || (visitor ? "Rank not set" : "Unranked")}</span></div> : <CircularMetric milestone={record.completion === 100} label="Completion" value={metricRingFill(record.completion,"completion")} text={record.completion === null ? record.source === "steam" ? "N/A" : "—" : record.completion + "%"} accessible={record.completion === null ? record.source === "steam" ? record.completionStatus === "private" ? "Completion unavailable: make My Profile and Game details public in Steam, then refresh stats" : "Completion unavailable: Steam has no accessible achievement data for this game" : visitor ? "Completion not set" : "Completion awaiting account sync" : record.completion + "% completion"} />}</div>
        </ProfileGlassCard>;
}
export function ProfileStoryStats({ records: allRecords, variant = "library", onAdd }: { records: LibraryRecord[]; variant?: "overview" | "library"; onAdd?: () => void }) {
 const statistics=libraryStatistics(allRecords,libraryGame,gameRanks);
 const mobileRecords=allRecords.filter(record=>isMobileGame(libraryGame(record)));
 const records = allRecords.filter(record => gameLibraryGroup(libraryGame(record) ?? {category:""}) === "story");
 const fpsCount = allRecords.filter(record => gameLibraryGroup(libraryGame(record) ?? {category:""}) === "fps").length;
 if (!allRecords.length && onAdd) return <ProfileGlassCard className={`${styles.dashboard} ${styles.overviewStats}`} aria-label="Stats"><ProfileEmptyContent title="Stats" action="Add games" onAction={onAdd} /></ProfileGlassCard>;
 return <ProfileGlassCard className={`${styles.dashboard} ${styles.overviewStats}`} data-stats-variant={variant} aria-label="Game stats">
      <h2 className={styles.statsHeading}>Stats</h2>
      <div className={styles.summaryGrid}>
        <div><SquaresFour size={16} aria-hidden="true"/><span>Variety games</span><strong>{records.length}</strong></div>
        <div><GameController size={16} aria-hidden="true"/><span>FPS & shooters</span><strong>{fpsCount}</strong></div>
        <div><DeviceMobile size={16} aria-hidden="true"/><span>Mobile games</span><strong>{mobileRecords.length}</strong></div>
        <div><Clock size={16} aria-hidden="true"/><span>Total playtime</span><strong>{statistics.totalHours===null?"—":statsNumberFormat.format(statistics.totalHours)+" h"}</strong></div>
        <div><ChartBar size={16} aria-hidden="true"/><span>Avg. playtime</span><strong>{statistics.averageHours===null?"—":statsNumberFormat.format(statistics.averageHours)+" h"}</strong></div>
        <div><CheckCircle size={16} aria-hidden="true"/><span>Avg. progress</span><strong>{statistics.averageCompletion===null?"—":statsNumberFormat.format(statistics.averageCompletion)+"%"}</strong></div>
      </div>
</ProfileGlassCard>;
}
