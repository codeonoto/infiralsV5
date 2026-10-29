"use client";

import { useState } from "react";
import { useEsportsAccent } from "@/components/esports/use-esports-accent";
import { esportsAccentPresets, normalizeEsportsAccent } from "@/lib/esports/accent-color";
import { StandingsPoster, type StandingsPosterData } from "@/components/esports/standings-poster";
import { PosterFrame } from "@/components/esports/poster-frame";
import type { BmsdTeam } from "@/lib/esports/types";
import type { PosterEventStatus } from "@/lib/esports/standings-poster";
import styles from "@/components/esports/standings-poster.module.css";

export function PosterPreview({logos=[]}:{logos?:{id:string;src:string;variants?:{light:string;dark:string}}[]}) {
  const {accent,setAccent}=useEsportsAccent();
  const [international,setInternational]=useState(true);
  const [status,setStatus]=useState<PosterEventStatus>("completed");
  const [smashWon,setSmashWon]=useState(true);
  const countries=["IN","TH","BR","JP","KR","NP","ID","MY","VN","TR","PK","MN","PH","BD","GB","US"];
  const teams:BmsdTeam[]=Array.from({length:16},(_,i)=>({id:`sample-${i}`,rank:i+1,team:`Team ${String(i+1).padStart(2,"0")}`,code:`T${i+1}`,logoSrc:"",countryCode:international?countries[i]:"IN",played:18,wins:[3,3,2,2,2,1,1,1,1,1,1,0,0,0,0,0][i],placement:48-i*2,eliminations:98-i*5,points:146-i*7,qualifiedThrough:"Direct qualifiers"}));
  const standardLogo=logos.find(row=>row.id==="bmsd-2026"),smashLogo=logos.find(row=>row.id==="pmgo-2026-s2");
  const data:StandingsPosterData={game:"BGMI",event:"Event name",location:"Location",group:"Group B",date:"2026-10-21",eventLogoSrc:standardLogo?.src||"/dev/esports-artwork/bmsd-2026--tournament-logo",eventLogoVariants:standardLogo?.variants,stage:"Grand Finals",day:3,afterMatch:18,teams,status};
  const smashData:StandingsPosterData={...data,game:"PUBG Mobile",eventLogoSrc:smashLogo?.src||"/dev/esports-artwork/pmgo-2026-s1--tournament-logo",eventLogoVariants:smashLogo?.variants,eventLogoTone:"dark",status:smashWon?"completed":"ongoing",smash:{threshold:100,championTeamId:smashWon?teams[2].id:undefined,decidedAfterMatch:smashWon?18:undefined}};
  function pair(poster:StandingsPosterData){return <div className={styles.pair}>{(["light","dark"] as const).map(mode=><section key={mode}><h3 className={styles.modeLabel}>{mode==="light"?"Light":"Dark"}</h3><PosterFrame className={styles.frame}><StandingsPoster data={poster} mode={mode} accent={accent}/></PosterFrame></section>)}</div>;}
  return <div className={styles.preview}>
    <div className={styles.intro}><h1>Points table posters</h1><p>1080 × 1350 px · 16 teams · Sample teams, nationalities and scores for design review.</p></div>
    <div className={styles.controls}><label>Accent color<input aria-label="Poster accent color" type="color" value={accent} onChange={event=>setAccent(normalizeEsportsAccent(event.target.value))}/></label>{esportsAccentPresets.map(preset=><button key={preset.name} type="button" aria-pressed={accent===preset.color.toUpperCase()} onClick={()=>setAccent(preset.color)}>{preset.name}</button>)}<label className={styles.scope}><input type="checkbox" checked={international} onChange={event=>setInternational(event.target.checked)}/>International teams</label></div>
    <section className={styles.variant} aria-labelledby="standard-posters"><header className={styles.variantHeader}><div><h2 id="standard-posters">Standard standings</h2><p>Top-three fills and the winner trophy appear when the event is completed.</p></div><label>Event status<select value={status} onChange={event=>setStatus(event.target.value as PosterEventStatus)}><option value="ongoing">Ongoing</option><option value="completed">Completed</option></select></label></header>{pair(data)}</section>
    <section className={styles.variant} aria-labelledby="smash-posters"><header className={styles.variantHeader}><div><h2 id="smash-posters">Smash standings</h2><p>The confirmed winner appears first, even with fewer points than the leader.</p></div><label><input type="checkbox" checked={smashWon} onChange={event=>setSmashWon(event.target.checked)}/>Smash winner decided</label></header>{pair(smashData)}</section>
  </div>;
}
