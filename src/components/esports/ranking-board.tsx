"use client";
import Image from "next/image";
import { useState } from "react";
import { ArrowLeftIcon,ArrowRightIcon,UserIcon,UsersThreeIcon } from "@phosphor-icons/react";
import type { RankingBoard as Board,RankingKind } from "@/lib/esports/rankings";
import { rankingPage } from "@/lib/esports/rankings";
import { esportsGames,type GameId } from "@/lib/esports/types";
import s from "./ranking-board.module.css";

export function RankingBoard({game,boards}:{game:GameId;boards:Board[]}){
 const [kind,setKind]=useState<RankingKind>("teams"),[query,setQuery]=useState(""),[page,setPage]=useState(0);
 const available=boards.filter(board=>board.game===game&&board.kind===kind),board=available[0];
 const filtered=board?.rows.filter(row=>(row.name+" "+row.team).toLowerCase().includes(query.trim().toLowerCase()))??[];
 const pages=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(page,pages-1),rows=board?rankingPage(board.rows,current,query):[];
 return <section className={s.rankings} aria-label="Esports rankings"><header className={s.heading}><h2>{esportsGames.find(item=>item.id===game)?.label} rankings</h2><nav aria-label="Ranking type">{(["teams","players"] as const).map(value=><button type="button" key={value} aria-pressed={kind===value} onClick={()=>{setKind(value);setPage(0);setQuery("");}}>{value==="teams"?"Teams":"Players"}</button>)}</nav></header>
 <div className={s.controls}><label>Search {kind}<input type="search" placeholder="Name or team" value={query} onChange={event=>{setQuery(event.target.value);setPage(0);}}/></label><span>{filtered.length} {kind}</span></div>
 {board?<><ol className={s.cards}>{rows.map(row=>{const featured=row.rank<=3,showPhoto=kind==="teams"||row.rank<=10,Icon=kind==="teams"?UsersThreeIcon:UserIcon;return <li key={row.id} data-rank={row.rank} data-featured={featured} data-large={row.rank<=10} data-photo={showPhoto&&Boolean(row.photo)}><article className={s.card}><div className={s.body}><div className={s.copy}><header><span className={s.place}>#{String(row.rank).padStart(2,"0")}</span><h3>{row.name}</h3></header><dl><div><dt>Ranking points</dt><dd>{new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(row.points)}</dd></div>{row.team&&<div><dt>{kind==="players"?"Team":"Organization"}</dt><dd>{row.team}</dd></div>}{row.metrics.map((metric,index)=><div key={index}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl></div>{showPhoto&&<div className={s.photo}>{row.photo?<Image src={row.photo} alt={row.name} width={720} height={900} unoptimized style={{objectPosition:row.photoPosition??"50% 100%"}}/>:<Icon size={featured?90:36} aria-hidden="true"/>}</div>}</div>{featured&&<div className={s.medal} aria-hidden="true"/>}</article></li>;})}</ol>{!rows.length&&<p className={s.empty}>No rankings match this search.</p>}<footer className={s.pagination}><span>{filtered.length?current*10+1:0}–{Math.min((current+1)*10,filtered.length)} of {filtered.length}</span><button type="button" disabled={current===0} aria-label="Previous 10 rankings" onClick={()=>setPage(current-1)}><ArrowLeftIcon size={20}/></button><button type="button" disabled={current>=pages-1} aria-label="Next 10 rankings" onClick={()=>setPage(current+1)}><ArrowRightIcon size={20}/></button></footer><div className={s.source}><div><strong>{game==="bgmi"?"KIE":board.system}</strong><span>Source date: {board.asOf} · {board.season}</span></div><a href={game==="bgmi"?"https://kraftonindiaesports.com/rankings/allTeams":board.sourceUrl} target="_blank" rel="noreferrer">{game==="bgmi"?"KRAFTON India Esports":board.sourceLabel}</a></div></>:<p className={s.empty}>No sourced {kind} ranking has been published for this game yet.</p>}
 </section>;
}
