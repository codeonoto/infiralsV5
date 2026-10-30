import type { CSSProperties } from "react";
import Image from "next/image";
import { BrandLogo } from "@/components/brand-logo";
import { esportsThemeVariables, type EsportsAccent, type EsportsColorMode } from "@/lib/esports/accent-color";
import { showTeamFlags } from "@/lib/esports/team-nationality";
import { TeamNationalityFlag } from "./team-nationality-flag";
import base from "./standings-poster.module.css";
import sidebar from "./esports-sidebar.module.css";
import styles from "./stage-poster.module.css";

export type StagePosterTeam = {
  id: string;
  name: string;
  code: string;
  logoSrc?: string;
  logoBackground?: string;
  countryCode?: string;
};

export type StagePosterGroup = { name: string; teamIds: readonly string[] };

export type StagePosterData = {
  game: string;
  event: string;
  stage: string;
  location?: string;
  startsOn?: string;
  endsOn?: string;
  dayCount?: number;
  teams: readonly StagePosterTeam[];
  groups?: readonly StagePosterGroup[];
  eventLogoSrc?: string;
  eventLogoVariants?: { light: string; dark: string };
  eventLogoTone?: "dark" | "light";
  officialUrl?: string;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? "" : dateFormat.format(date).toUpperCase();
}

/** Stage field in group order, with every listed entrant shown once. */
export function stagePosterField(data: StagePosterData) {
  const byId = new Map(data.teams.map(team => [team.id, team]));
  const seen = new Set<string>();
  const ordered: StagePosterTeam[] = [];
  const groupOf = new Map<string, string>();
  const add = (team?: StagePosterTeam) => {
    if (!team || seen.has(team.id)) return;
    seen.add(team.id);
    ordered.push(team);
  };
  const groups = (data.groups ?? []).filter(group => group.teamIds.length);
  for (const group of groups) {
    for (const id of group.teamIds) {
      if (!groupOf.has(id)) groupOf.set(id, group.name);
      add(byId.get(id));
    }
  }
  for (const team of data.teams) add(team);
  return { ordered, groupOf, groups };
}

const fieldSize = (count: number) => count <= 8 ? "small" : count <= 16 ? "medium" : count <= 24 ? "large" : "xlarge";

export function StagePoster({ data, mode, accent }: { data: StagePosterData; mode: EsportsColorMode; accent: EsportsAccent }) {
  const { ordered, groupOf, groups } = stagePosterField(data);
  const flags = showTeamFlags(ordered);
  const count = ordered.length;
  const dateRange = [formatDate(data.startsOn), formatDate(data.endsOn)].filter(Boolean).join(" – ");
  const officialUrl = data.officialUrl ?? (data.game === "BGMI" ? "https://www.battlegroundsmobileindia.com/" : "https://esports.pubgmobile.com/");
  const officialLabel = new URL(officialUrl).hostname.replace(/^www\./, "");
  return <article className={`${base.poster} ${styles.poster}`} style={esportsThemeVariables(accent, mode) as CSSProperties} data-poster-mode={mode} data-poster-kind="stage" data-poster-format="stage" aria-label={`${mode} stage field poster`}>
    <div className={base.heading}><div><p>{data.event}{data.location ? ` / ${data.location}` : ""}</p><h2>STAGE FIELD</h2><strong className={base.day}>{data.stage}</strong></div><div className={base.eventIdentity}>{data.eventLogoSrc && <div className={base.eventLogo} data-logo-tone={data.eventLogoVariants ? undefined : data.eventLogoTone}><Image src={data.eventLogoVariants?.[mode] || data.eventLogoSrc} alt={`${data.event} logo`} width={120} height={120} unoptimized /></div>}<header className={base.brand}><span className={`${sidebar.brandLockup} ${base.brandLockup}`}><span className={`${sidebar.brandStamp} ${base.brandStamp}`}><BrandLogo decorative /></span><span className={`${sidebar.brandWord} ${base.brandWord}`}>INFIRALS<small>ESPORTS</small></span></span></header><span>{dateRange}{data.dayCount ? ` · ${data.dayCount} DAYS` : ""}</span></div></div>
    <div className={`${base.stage} ${styles.banner}`}><strong>{count} {count === 1 ? "TEAM" : "TEAMS"}</strong><span>{groups.length > 1 ? `${groups.length} GROUPS` : "SINGLE LOBBY"}</span></div>
    <div className={styles.meta}>{data.game && <span>{data.game}</span>}{dateRange && <span>{dateRange}</span>}{groups.map(group => <span key={group.name}>{group.name} · {group.teamIds.length} teams</span>)}</div>
    {count ? <div className={styles.field} data-field-size={fieldSize(count)}>{ordered.map(team => <div className={styles.card} key={team.id}><div className={styles.cardTop}><span className={styles.cardLogo} style={team.logoBackground ? { background: team.logoBackground } : undefined}>{team.logoSrc ? <Image src={team.logoSrc} alt="" width={96} height={96} unoptimized /> : <span aria-hidden="true">{team.code.slice(0, 4)}</span>}</span><span className={styles.cardCode}>{team.code}</span><span className={styles.cardFlag}><TeamNationalityFlag countryCode={team.countryCode} visible={flags} /></span></div><div className={styles.cardBottom}><span className={styles.cardTeamName}>{team.name}</span>{groups.length > 1 && groupOf.get(team.id) && <span className={styles.cardGroup}>{groupOf.get(team.id)}</span>}</div></div>)}</div> : <p className={styles.empty}>Entrants TBD</p>}
    <footer className={base.footer}><p>INFIRALS provides independent event coverage and is not an event partner or organizer.</p><div><span>Official updates: <a href={officialUrl}>{officialLabel}</a></span><span>For live updates, visit <a href="https://infirals.in">infirals.in</a></span></div></footer>
  </article>;
}
