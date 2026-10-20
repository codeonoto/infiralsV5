"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type FocusEvent } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CaretDown, GameController } from "@phosphor-icons/react";
import { ProfileCardComponent } from "@/components/ui/profile-card-component";
import { cn } from "@/lib/utils";
import type { GamingDay } from "./activity-sample";
import styles from "./profile-activity-card.module.css";

type ActivityGame = { id: string; name: string; art: string; sessions: number };
type HoveredDay = { day: GamingDay; x: number; y: number };
const cellWidth = 14;
const cellGap = 3;
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function describeDay(day: GamingDay) {
  return `${day.sessions} sample ${day.sessions === 1 ? "session" : "sessions"} on ${dateFormat.format(new Date(`${day.date}T00:00:00Z`))}`;
}

/** Gaming adaptation of the supplied contribution-calendar reference; data only. */
export function ProfileActivityCard({ days, games, onGameClick, className, reduceEffects = false }: {
  days: GamingDay[];
  games: ActivityGame[];
  onGameClick: (id: string) => void;
  className?: string;
  reduceEffects?: boolean;
}) {
  const systemReducedMotion = useReducedMotion();
  const reduceMotion = systemReducedMotion || reduceEffects;
  const uid = useId();
  const calendarRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const drawerTrigger = useRef<HTMLButtonElement>(null);
  const [columns, setColumns] = useState(52);
  const [open, setOpen] = useState(false);
  const [activeCell, setActiveCell] = useState(0);
  const [hovered, setHovered] = useState<HoveredDay | null>(null);
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, index) => days.slice(index * 7, index * 7 + 7));
  const visibleWeeks = weeks.slice(-columns);
  const visibleDays = visibleWeeks.flat();
  const total = days.reduce((sum, day) => sum + day.sessions, 0);
  const transition = { duration: reduceMotion ? 0 : 0.18 };

  useLayoutEffect(() => {
    const element = calendarRef.current;
    if (!element) return;
    const fit = () => {
      const width = element.clientWidth;
      if (width) setColumns(Math.max(1, Math.min(52, Math.floor((width + cellGap) / (cellWidth + cellGap)))));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function showDay(day: GamingDay, event: MouseEvent<HTMLButtonElement> | FocusEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setHovered({ day, x: rect.left + rect.width / 2, y: rect.top });
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offsets: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    const offset = offsets[event.key];
    if (offset === undefined && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? visibleDays.length - 1 : Math.max(0, Math.min(visibleDays.length - 1, index + offset));
    setActiveCell(next);
    cellRefs.current[next]?.focus();
  }

  return (
    <ProfileCardComponent
      tone="charcoal"
      className={cn(styles.card, className)}
      aria-labelledby={`${uid}-heading`}
      aria-describedby={`${uid}-period`}
      data-reduced-motion={reduceMotion ? "true" : "false"}
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        setHovered(null);
        if (open) { setOpen(false); drawerTrigger.current?.focus(); }
      }}
    >
      <header className={styles.heading}>
        <h2 id={`${uid}-heading`}>Gaming activity</h2>
        <span>{total} sample sessions</span>
      </header>
      <span id={`${uid}-period`} className={styles.srOnly}>Sample 52-week period: 12 October 2025 to 10 October 2026. Narrow screens show the most recent weeks.</span>
      <div ref={calendarRef} className={styles.calendar}>
        {days.length ? <>
          <span className={styles.srOnly}>Use arrow keys to move between days. Home and End move to the first and last visible day.</span>
          <div className={styles.months} aria-hidden="true">
            {visibleWeeks.map((week, index) => {
              const month = week[0].date.slice(5, 7);
              const beginsMonth = index === 0 || visibleWeeks[index - 1][0].date.slice(5, 7) !== month;
              const hasRoom = index < visibleWeeks.length - 2;
              return <span key={week[0].date}>{beginsMonth && hasRoom ? monthNames[Number(month) - 1] : ""}</span>;
            })}
          </div>
          <motion.div className={styles.weeks} role="group" aria-label="Sample daily gaming sessions" inert={open} initial={false} animate={{ opacity: open ? 0.35 : 1 }} transition={transition}>
            {visibleWeeks.map((week, weekIndex) => <div className={styles.week} key={week[0].date}>
              {week.map((day, dayIndex) => {
                const index = weekIndex * 7 + dayIndex;
                return <button
                  type="button"
                  key={day.date}
                  ref={element => { cellRefs.current[index] = element; }}
                  className={styles.day}
                  data-level={day.level}
                  aria-label={describeDay(day)}
                  aria-describedby={hovered?.day.date === day.date ? `${uid}-tooltip` : undefined}
                  tabIndex={index === Math.min(activeCell, visibleDays.length - 1) ? 0 : -1}
                  onFocus={event => showDay(day, event)}
                  onBlur={() => setHovered(null)}
                  onMouseEnter={event => showDay(day, event)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={event => showDay(day, event)}
                  onKeyDown={event => moveFocus(event, index)}
                />;
              })}
            </div>)}
          </motion.div>
        </> : <p className={styles.empty}>No gaming activity yet.</p>}
      </div>
      <motion.div className={styles.drawer} layout data-open={open} transition={transition}>
        <div className={styles.drawerHeader}>
          <span>Top games</span>
          <div className={styles.stack} aria-hidden="true">
            {games.slice(0, 3).map(game => <span key={game.id}><Image src={game.art} alt="" width={36} height={36} unoptimized /></span>)}
          </div>
          <button ref={drawerTrigger} type="button" aria-label={open ? "Hide activity games" : "Show activity games"} aria-expanded={open} aria-controls={`${uid}-games`} onClick={() => { setHovered(null); setOpen(!open); }}>
            <motion.span animate={{ rotate: open ? 180 : 0 }} transition={transition}><CaretDown size={19} aria-hidden="true" /></motion.span>
          </button>
        </div>
        <div id={`${uid}-games`} hidden={!open}>
          <ul className={styles.gameList}>
            {games.length ? games.map(game => <li key={game.id}><button type="button" onClick={() => onGameClick(game.id)}><Image src={game.art} alt="" width={38} height={38} unoptimized /><span>{game.name}</span><span>{game.sessions}<GameController size={14} aria-hidden="true" /><span className={styles.srOnly}>sample sessions</span></span></button></li>) : <li className={styles.empty}>No sample games.</li>}
          </ul>
        </div>
      </motion.div>
      {hovered && createPortal(<AnimatePresence><motion.div
        id={`${uid}-tooltip`}
        role="tooltip"
        className={styles.tooltip}
        style={{ left: Math.max(145, Math.min(hovered.x, window.innerWidth - 145)), top: Math.max(48, hovered.y - 8) }}
        initial={false}
        animate={{ opacity: 1 }}
        transition={transition}
      >{describeDay(hovered.day)}</motion.div></AnimatePresence>, document.body)}
    </ProfileCardComponent>
  );
}
