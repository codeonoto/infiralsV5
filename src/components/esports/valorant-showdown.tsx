"use client";

import { formatEsportsDate,formatIstClock } from "@/lib/esports/date-time";
import { ArrowRightIcon, ArrowUpRightIcon, CalendarBlankIcon, CaretDownIcon, CrosshairIcon, MapPinIcon, PlayIcon } from "@phosphor-icons/react";
import type { EsportsView, ValorantCheckpoint } from "@/lib/esports/types";
import live from "./bgmi-live-feed.module.css";
import v from "./valorant-showdown.module.css";

const formatDate = (value:string) => formatEsportsDate(new Date(`${value}T00:00:00Z`));

export function ValorantShowdown({ data, view }: { data: ValorantCheckpoint; view: EsportsView }) {
  const activeIndex = data.maps.findIndex(map => map.status === "Live");
  const active = data.maps[Math.max(0,activeIndex)];
  const completed = data.maps.filter(map => map.status === "Completed");
  const recording = data.sources.find(source => source.label.includes("VLR"));
  return <div className={live.page} data-valorant-checkpoint="2026-10-17-lotus-halftime">
    <header className={live.heading}><div><h1>{data.event} - {data.stage}</h1></div><div className={live.checkpoint}><time dateTime={data.date}>{formatDate(data.date).toUpperCase()}</time><span>MAP {String(Math.max(0,activeIndex)+1).padStart(2,"0")} · {data.phase?.toUpperCase() ?? "MATCH RECORD"}</span></div></header>
    <div className={live.watchGrid}>
      <section className={live.printSection} aria-labelledby="valorant-series-title"><header className={live.printHeader}><h2 id="valorant-series-title">Series checkpoint</h2><span>Best of {data.bestOf}</span></header>
        <div className={v.seriesScore}><strong>{data.sides[0]}</strong><b>{data.score.join(" : ")}</b><strong>{data.sides[1]}</strong></div>
        <div className={v.mapCheckpoint}><CrosshairIcon size={19} aria-hidden="true" /><strong>{active?.name}</strong><span>{active?.score?.join(" : ") ?? "N/A"} · {data.phase ?? active?.status}</span></div>
        <dl className={v.facts}><div><dt><MapPinIcon size={16} aria-hidden="true" />Venue</dt><dd>{data.venue}</dd></div><div><dt><CalendarBlankIcon size={16} aria-hidden="true" />Scheduled</dt><dd>{formatDate(data.date)} · {formatIstClock(data.timeIST)}</dd></div><div><dt>Stage</dt><dd>{data.stage}</dd></div><div><dt>Maps complete</dt><dd>{completed.length} / {data.bestOf}</dd></div></dl>
        {recording && <div className={v.broadcast}><PlayIcon size={22} aria-hidden="true" /><div><strong>Match recording</strong><p>{data.sides.join(" vs ")}</p></div><a href={recording.url} target="_blank" rel="noreferrer">Record & VODs<ArrowUpRightIcon size={16} aria-hidden="true" /></a></div>}
      </section>
      <section className={live.printSection} aria-labelledby="valorant-maps-title"><header className={live.printHeader}><h2 id="valorant-maps-title">{view === "rankings" ? "Series overview" : "Map scores"}</h2><span>{completed.length} / {data.bestOf} complete</span></header><ol className={v.maps}>{data.maps.map((map,index) => <li key={map.name} data-state={map.status}><span className={v.mapNumber}>{String(index+1).padStart(2,"0")}</span><div><h3>{map.name}</h3><small>{map.status === "Completed" && map.score ? `${data.sides[map.score[0] > map.score[1] ? 0 : 1]} win` : map.status === "Live" ? data.phase ?? "In progress" : "Upcoming"}</small></div><strong>{map.score?.join(" : ") ?? "N/A"}</strong></li>)}</ol></section>
    </div>
    <hr className={live.sectionDivider} />
    <section className={live.printSection}><header className={live.printHeader}><h2>Match rosters</h2><span>{data.teams.length} teams</span></header><div className={v.rosters}>{data.teams.map(team => <section className={v.rosterCard} key={team.code}><h3>{team.name}</h3><ul>{[...team.players].sort((a,b)=>a.localeCompare(b)).map(player=><li key={player}>{player}</li>)}</ul></section>)}</div></section>
    <hr className={live.sectionDivider} />
    <section className={live.printSection}><header className={live.printHeader}><h2>Map veto</h2><span>Best of {data.bestOf}</span></header><div className={v.veto}>{data.veto.map(item => <div key={`${item.team}-${item.map}`} data-action={item.action}><span>{item.team === "—" ? "Decider" : `${item.team} · ${item.action}`}</span><strong>{item.map}</strong></div>)}</div></section>
    <hr className={live.sectionDivider} />
    <section className={live.printSection}><header className={live.printHeader}><h2>Road to final</h2><span>Double elimination</span></header><div className={v.routeGrid}>
      <div className={v.previousRounds}>{data.priorMatches.map(match => { const winner=match.sides[match.score[0]>match.score[1]?0:1]; return <article className={v.routeCard} key={match.stage}><h3>{match.stage}</h3><time dateTime={match.date}>{formatDate(match.date)}</time><p>{match.sides[0]}<strong>{match.score[0]}</strong></p><p>{match.sides[1]}<strong>{match.score[1]}</strong></p><footer>{match.stage === "Upper Final" ? `${winner} advance to Grand Final; the other team enters ${data.stage}.` : `${winner} advance to ${data.stage}.`}</footer></article>; })}</div>
      <ArrowRightIcon className={v.connector} size={22} aria-hidden="true" />
      <article className={v.routeCard} data-current><h3>{data.stage}</h3><time dateTime={data.date}>{formatDate(data.date)}</time><p>{data.sides[0]}<strong>{data.score[0]}</strong></p><p>{data.sides[1]}<strong>{data.score[1]}</strong></p><footer>{active?.name} · {data.phase ?? active?.status}</footer></article>
      <ArrowRightIcon className={v.connector} size={22} aria-hidden="true" />
      <article className={v.routeCard}><h3>Grand Final</h3><p>{data.finalOpponent ?? "TBD"}</p><p>Winner of {data.stage}</p></article>
    </div></section>
    <hr className={live.sectionDivider} />
    <details className={live.sourceRecord}><summary><span>Sources & match record</span><CaretDownIcon size={18} aria-hidden="true" /></summary><div className={live.sourceBody}><p>Historical checkpoint: {formatDate(data.date)}, {active?.name} {data.phase?.toLowerCase()}. Later results are excluded from this saved match view.</p><ul>{data.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer"><span>{source.label}</span><ArrowUpRightIcon size={16} aria-hidden="true" /></a></li>)}</ul></div></details>
  </div>;
}
