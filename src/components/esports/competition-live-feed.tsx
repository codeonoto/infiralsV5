"use client";
import Link from 'next/link';
import type {PublishedCompetition} from '@/lib/esports/competition';
import {esportsHref} from '@/lib/esports/section-navigation';
import s from './competition-record.module.css';
import {EventLogo} from './event-logo';

export function CompetitionLiveFeed({record,now}:{record:PublishedCompetition;now:number}){
  const e=record.published,stageId=e.lifecycle?.stageId,team=(id:string|null)=>e.teams.find(t=>t.id===id)?.name??'TBD';
  const board=e.standings.find(b=>b.stageId===stageId)??e.standings.at(-1);
  const series=e.series.filter(m=>!stageId||m.stageId===stageId).slice(-12);
  const matches=e.brMatches.filter(m=>!stageId||m.stageId===stageId).slice(-12);
  const broadcasts=(e.broadcasts??[]).filter(b=>!b.stageId||!stageId||b.stageId===stageId);
  const stale=now-Date.parse(record.checkedAt)>45*60000;
  return <section className={s.record} aria-label={`${e.name} event feed`}>
    <header>{e.media?.logoSrc&&<EventLogo src={e.media.logoSrc} variants={e.media.logoVariants} width={120} height={80}/>}<h2>{e.name}{e.stages.find(s=>s.id===stageId)?.name?` · ${e.stages.find(s=>s.id===stageId)!.name}`:''}</h2><p>{e.lifecycle?.matchLive?'Match live · source confirmed':'Event in progress'} · {stale?'Showing last verified data':'Published source data'}</p></header>
    {broadcasts.length>0&&<div className={s.controls}>{broadcasts.map(b=><a key={b.id} href={b.url} target='_blank' rel='noopener noreferrer'>{b.title}{b.kind==='recording'?' · Recording':''}</a>)}</div>}
    {!broadcasts.length&&<p>The source has not supplied a broadcast link yet.</p>}
    {board?<div className={s.table}><table><caption>{e.stages.find(s=>s.id===board.stageId)?.name??'Published standings'}{board.throughMatch!==null?` · After match ${board.throughMatch}`:''}</caption><thead><tr>{['Rank','Team','Played','Wins','Eliminations','Points'].map(v=><th key={v} scope='col'>{v}</th>)}</tr></thead><tbody>{[...board.rows].sort((a,b)=>a.rank-b.rank).map(r=><tr key={r.teamId}><td>{r.rank}</td><td>{team(r.teamId)}</td><td>{r.played??'—'}</td><td>{r.wins??'—'}</td><td>{r.eliminations??'—'}</td><td>{r.points}</td></tr>)}</tbody></table></div>:e.format==='battle-royale'&&<p>Cumulative standings are awaiting a source-confirmed table.</p>}
    {series.length>0&&<div className={s.table}><table><caption>Series updates</caption><thead><tr><th>Teams</th><th>Score</th><th>Format</th><th>Status</th></tr></thead><tbody>{series.map(m=><tr key={m.id}><td>{team(m.teamIds[0])} vs {team(m.teamIds[1])}</td><td>{m.score[0]??'—'} : {m.score[1]??'—'}</td><td>{m.bestOf?`BO${m.bestOf}`:'Pending source rules'}</td><td>{m.status==='reported'?'Source result · details incomplete':m.status}</td></tr>)}</tbody></table></div>}
    {matches.length>0&&<div className={s.table}><table><caption>Latest completed matches</caption><thead><tr><th>Map</th><th>Winner</th><th>Eliminations</th><th>Points</th></tr></thead><tbody>{matches.map(m=>{const winner=m.results.find(r=>r.placement===1);return <tr key={m.id}><td>{m.map}</td><td>{winner?team(winner.teamId):'—'}</td><td>{winner?.eliminations??'—'}</td><td>{winner?.points??'—'}</td></tr>;})}</tbody></table></div>}
    <p>Last source check: {new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(record.checkedAt))} IST</p>
    <Link href={esportsHref(e.game,`events/${e.id}`)}>Full event, broadcasts, teams and match results</Link>
  </section>;
}
