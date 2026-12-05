import type { CSSProperties } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { esportsThemeVariables, type EsportsAccent, type EsportsColorMode } from "@/lib/esports/accent-color";
import type { BmsdTeam } from "@/lib/esports/types";
import { showTeamFlags } from "@/lib/esports/team-nationality";
import { TeamNationalityFlag } from "./team-nationality-flag";
import Image from "next/image";
import standings from "./bgmi-live-feed.module.css";
import medal from "./esports-finishes.module.css";
import styles from "./standings-poster.module.css";
import sidebar from "./esports-sidebar.module.css";
import { posterStandings, type PosterEventStatus, type PosterSmash } from "@/lib/esports/standings-poster";
import { TrophyImage } from "./trophy-image";

type PosterTeam = Pick<BmsdTeam, "id" | "rank" | "team" | "code" | "countryCode" | "points"> & {
  logoSrc?: string; played: number | null; wins: number | null; eliminations: number | null; placement: number | null;
  bonusPoints?: number | null;
};

export type StandingsPosterData = {
  game: string; event: string; stage: string; day?: number; afterMatch: number;
  teams: readonly PosterTeam[]; winLabel?: string;
  status: PosterEventStatus;
  eventLogoSrc?: string;
  eventLogoVariants?: {light:string;dark:string};
  location?: string; group?: string; date?: string;
  showChicken?: boolean;
  showFlags?: boolean;
  eventLogoTone?: "dark" | "light";
  smash?: PosterSmash;
  officialUrl?: string;
};

export function StandingsPoster({data,mode,accent}:{data:StandingsPosterData;mode:EsportsColorMode;accent:EsportsAccent}) {
  const flags=data.showFlags??showTeamFlags(data.teams),bonus=data.teams.some(team=>(team.bonusPoints??0)>0),chickenWins=data.showChicken??(data.winLabel!=="Booyah");
  const rows=posterStandings(data.teams,data.status,data.smash);
  const officialUrl=data.officialUrl??(data.game==="BGMI"?"https://www.battlegroundsmobileindia.com/":"https://esports.pubgmobile.com/");
  const officialLabel=new URL(officialUrl).hostname.replace(/^www\./,"");
  return <article className={styles.poster} style={esportsThemeVariables(accent,mode) as CSSProperties} data-poster-mode={mode} data-poster-status={data.status} data-poster-format={data.smash?"smash":"standard"} aria-label={`${mode} ${data.smash?"smash":"points table"} poster`}>


    <div className={styles.heading}><div><p>{data.event}{data.location?` / ${data.location}`:""}</p><h2>STANDINGS</h2><strong className={styles.day}>{data.day !== undefined && `DAY ${data.day} · `}{data.group??data.stage}</strong></div><div className={styles.eventIdentity}>{data.eventLogoSrc&&<div className={styles.eventLogo} data-logo-tone={data.eventLogoVariants?undefined:data.eventLogoTone}><Image src={data.eventLogoVariants?.[mode]||data.eventLogoSrc} alt={`${data.event} logo`} width={100} height={100} unoptimized/></div>}<header className={styles.brand}><span className={`${sidebar.brandLockup} ${styles.brandLockup}`}><span className={`${sidebar.brandStamp} ${styles.brandStamp}`}><BrandLogo decorative /></span><span className={`${sidebar.brandWord} ${styles.brandWord}`}>INFIRALS<small>ESPORTS</small></span></span></header><span>{data.date?`${new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(`${data.date}T00:00:00Z`)).toUpperCase()} · `:""}AFTER MATCH {data.afterMatch}</span></div></div>
    <div className={styles.stage}><strong>POINTS TABLE</strong><span>{data.status==="completed"?"FINAL STANDINGS":"TOURNAMENT STANDINGS"}</span></div>
    <table className={`${standings.standingsTable} ${styles.table}`}>
      <caption className={styles.caption}>{data.event} · {data.stage} · After Match {data.afterMatch}</caption>
      <colgroup><col style={{width:60}}/><col/><col style={{width:64}}/><col style={{width:96}}/><col style={{width:90}}/><col style={{width:94}}/>{bonus&&<col style={{width:76}}/>}<col style={{width:104}}/></colgroup>
      <thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">MP</th><th scope="col">{data.winLabel??"WWCD"}</th><th scope="col">Finish</th><th scope="col">Position</th>{bonus&&<th scope="col">Bonus</th>}<th scope="col">Total</th></tr></thead>
      <tbody>{rows.map(({team,rank,medalRank,trophy,qualified,smashCutoff,champion:isChampion})=><tr key={team.id} className={medal.medalRow} data-medal={medalRank} data-champion={isChampion||undefined} data-smash-qualified={qualified||undefined} data-smash-cutoff={smashCutoff||undefined}><td>{trophy?<><span className={styles.caption}>Winner</span><TrophyImage size={30}/></>:String(rank).padStart(2,"0")}</td><th scope="row" className={styles.teamCell}><span className={styles.team}><TeamNationalityFlag countryCode={team.countryCode} visible={flags}/><span className={styles.logo}>{team.logoSrc?<Image src={team.logoSrc} alt="" width={30} height={30} unoptimized/>:team.code}</span><span className={styles.teamLabel}><span className={styles.teamName}>{team.team}</span></span></span>{isChampion&&<span className={`${standings.smashWinner} ${styles.winnerBadge}`}>SMASH WINNER</span>}{smashCutoff&&<span className={`${standings.smashTarget} ${styles.smashTarget}`}>SMASH POINT: {data.smash?.threshold}</span>}</th><td>{team.played ?? "—"}</td><td>{(team.wins ?? 0)>0&&chickenWins?<span className={`${standings.wwcdValue} ${styles.wwcd}`}><Image src="/dev/esports-artwork/chicken?v=oracle-20261027" alt="" width={32} height={32} unoptimized/><span aria-hidden="true">× {team.wins}</span></span>:team.wins ?? "—"}</td><td>{team.eliminations ?? "—"}</td><td>{team.placement ?? "—"}</td>{bonus&&<td>{team.bonusPoints??0}</td>}<td className={standings.standingTotal}>{team.points}</td></tr>)}</tbody>
    </table>
    <footer className={styles.footer}><p>INFIRALS provides independent event coverage and is not an event partner or organizer.</p><div><span>Official updates: <a href={officialUrl}>{officialLabel}</a></span><span>For live updates, visit <a href="https://infirals.in">infirals.in</a></span></div></footer>
  </article>;
}
