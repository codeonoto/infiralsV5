"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { useEsportsAccent } from "@/components/esports/use-esports-accent";
import { esportsAccentPresets, normalizeEsportsAccent } from "@/lib/esports/accent-color";
import { StandingsPoster, type StandingsPosterData } from "@/components/esports/standings-poster";
import { StagePoster, type StagePosterData } from "@/components/esports/stage-poster";
import { StagePosterDownload } from "@/components/esports/stage-poster-download";
import { PosterFrame } from "@/components/esports/poster-frame";
import { bmsdTeamArtwork } from "@/lib/esports/bmsd-team-artwork";
import type { BmsdTeam } from "@/lib/esports/types";
import type { PosterEventStatus } from "@/lib/esports/standings-poster";
import styles from "@/components/esports/standings-poster.module.css";

export function PosterPreview({logos=[]}:{logos?:{id:string;src:string;variants?:{light:string;dark:string}}[]}) {
  const {accent,setAccent}=useEsportsAccent();
  const [international,setInternational]=useState(true);
  const [status,setStatus]=useState<PosterEventStatus>("completed");
  const [smashWon,setSmashWon]=useState(true);
  const [stageSize,setStageSize]=useState(16);
  const countries=["IN","TH","BR","JP","KR","NP","ID","MY","VN","TR","PK","MN","PH","BD","GB","US"];
  const teams:BmsdTeam[]=Array.from({length:16},(_,i)=>({id:`sample-${i}`,rank:i+1,team:`Team ${String(i+1).padStart(2,"0")}`,code:`T${i+1}`,logoSrc:"",countryCode:international?countries[i]:"IN",played:18,wins:[3,3,2,2,2,1,1,1,1,1,1,0,0,0,0,0][i],placement:48-i*2,eliminations:98-i*5,points:146-i*7,qualifiedThrough:"Direct qualifiers"}));
  const standardLogo=logos.find(row=>row.id==="bmsd-2026"),smashLogo=logos.find(row=>row.id==="pmgo-2026-s2");
  const data:StandingsPosterData={game:"BGMI",event:"Event name",location:"Location",group:"Group B",date:"2026-10-21",eventLogoSrc:standardLogo?.src||"/dev/esports-artwork/bmsd-2026--tournament-logo",eventLogoVariants:standardLogo?.variants,stage:"Grand Finals",day:3,afterMatch:18,teams,status};
  const smashData:StandingsPosterData={...data,game:"PUBG Mobile",eventLogoSrc:smashLogo?.src||"/dev/esports-artwork/pmgo-2026-s1--tournament-logo",eventLogoVariants:smashLogo?.variants,eventLogoTone:"dark",status:smashWon?"completed":"ongoing",smash:{threshold:100,championTeamId:smashWon?teams[2].id:undefined,decidedAfterMatch:smashWon?18:undefined}};
  const stageRoster=[["bgmi-soul","Soul","SOUL","IN"],["bgmi-godl","GodLike","GODL","IN"],["bgmi-8bit","8Bit","8BIT","IN"],["bgmi-k9","K9 Esports","K9","TH"],["bgmi-gdr","Gods Reign","GDR","IN"],["bgmi-rntx","Revenant XSpark","RNTX","IN"],["bgmi-tag","TAG Esports","TAG","IN"],["bgmi-or","OR Esports","OR","IN"],["bgmi-v1ba","V1BA","V1BA","BR"],["bgmi-welt","Welt Esports","WELT","IN"],["bgmi-ninz","NINZ","NINZ","JP"],["bgmi-myth","Myth Esports","MYTH","IN"],["bgmi-wf","Wyld Fangs","WF","IN"],["bgmi-nbe","NBE Esports","NBE","IN"],["bgmi-bleg","BLEG","BLEG","IN"],["bgmi-gens","GenS","GENS","IN"],["bgmi-m4","M4 Esports","M4","IN"],["bgmi-qs","QuickSync","QS","IN"],["bgmi-iris","Iris","IRIS","KR"],["bgmi-h4k","H4K","H4K","IN"],["bgmi-diem","Diem","DIEM","VN"],["bgmi-ww","Wicked Wolves","WW","IN"],["bgmi-tkm","Team KM","TKM","IN"],["bgmi-santa","Santa","SANTA","MN"],["bgmi-sbs","SBS","SBS","IN"],["bgmi-wind","Wind","WIND","NP"],["bgmi-genxfm","GenX FM","GENX","IN"],["bgmi-godfvr","God Fvr","GDFV","IN"],["bgmi-4end","4End","4END","IN"],["bgmi-nqsh","NQSH","NQSH","PK"],["bgmi-rising","Rising","RSG","ID"],["bgmi-7gods","7Gods","7G","IN"]] as const;
  const stageTeams=Array.from({length:stageSize},(_,i)=>{const[asset,name,code,country]=stageRoster[i%stageRoster.length];const artwork=bmsdTeamArtwork[asset];return{id:`stage-${i}-${asset}`,name,code,logoSrc:artwork?.logoSrc,logoBackground:artwork?.logoBackground,countryCode:international?country:"IN"};});
  const stageMid=Math.ceil(stageSize/2);
  const stageData:StagePosterData={game:"BGMI",event:"Event name",location:"Location",stage:stageSize>16?"Group Stage":"Grand Finals",startsOn:"2026-11-02",endsOn:"2026-11-03",dayCount:2,teams:stageTeams,groups:stageSize>8?[{name:"Group A",teamIds:stageTeams.slice(0,stageMid).map(team=>team.id)},{name:"Group B",teamIds:stageTeams.slice(stageMid).map(team=>team.id)}]:[],eventLogoSrc:data.eventLogoSrc,eventLogoVariants:data.eventLogoVariants,officialUrl:"https://www.battlegroundsmobileindia.com/"};
  function pair(render:(mode:"light"|"dark")=>ReactNode){return <div className={styles.pair}>{(["light","dark"] as const).map(mode=><section key={mode}><h3 className={styles.modeLabel}>{mode==="light"?"Light":"Dark"}</h3><PosterFrame className={styles.frame}>{render(mode)}</PosterFrame></section>)}</div>;}
  return <div className={styles.preview}>
    <div className={styles.intro}><h1>Points table posters</h1><p>1080 × 1350 px · 16 teams · Sample teams, nationalities and scores for design review.</p></div>
    <div className={styles.controls}><label>Accent color<input aria-label="Poster accent color" type="color" value={accent} onChange={event=>setAccent(normalizeEsportsAccent(event.target.value))}/></label>{esportsAccentPresets.map(preset=><button key={preset.name} type="button" aria-pressed={accent===preset.color.toUpperCase()} onClick={()=>setAccent(preset.color)}>{preset.name}</button>)}<label className={styles.scope}><input type="checkbox" checked={international} onChange={event=>setInternational(event.target.checked)}/>International teams</label></div>
    <section className={styles.variant} aria-labelledby="standard-posters"><header className={styles.variantHeader}><div><h2 id="standard-posters">Standard standings</h2><p>Top-three fills and the winner trophy appear when the event is completed.</p></div><label>Event status<select value={status} onChange={event=>setStatus(event.target.value as PosterEventStatus)}><option value="ongoing">Ongoing</option><option value="completed">Completed</option></select></label></header>{pair(mode=><StandingsPoster data={data} mode={mode} accent={accent}/>)}</section>
    <section className={styles.variant} aria-labelledby="smash-posters"><header className={styles.variantHeader}><div><h2 id="smash-posters">Smash standings</h2><p>The confirmed winner appears first, even with fewer points than the leader.</p></div><label><input type="checkbox" checked={smashWon} onChange={event=>setSmashWon(event.target.checked)}/>Smash winner decided</label></header>{pair(mode=><StandingsPoster data={smashData} mode={mode} accent={accent}/>)}</section>
    <section className={styles.variant} aria-labelledby="stage-posters"><header className={styles.variantHeader}><div><h2 id="stage-posters">Stage poster</h2><p>One stage&apos;s field and team count, in the points table poster theme. Download uses its own light or dark choice and accent colour.</p></div><div className={styles.stageTools}><label>Field size<select value={stageSize} onChange={event=>setStageSize(Number(event.target.value))}><option value={8}>8 teams</option><option value={16}>16 teams</option><option value={24}>24 teams</option><option value={32}>32 teams</option></select></label><StagePosterDownload data={stageData} defaultAccent={accent}/></div></header>{pair(mode=><StagePoster data={stageData} mode={mode} accent={accent}/>)}</section>
  </div>;
}
