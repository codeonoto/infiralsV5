"use client";
import {useRef,useState} from "react";
import {DownloadSimpleIcon} from "@phosphor-icons/react";
import type {BmsdCheckpoint,CompletedEsportsEvent} from "@/lib/esports/types";
import {normalizeEsportsAccent} from "@/lib/esports/accent-color";
import {StandingsPoster,type StandingsPosterData} from "./standings-poster";
import {esportsDefault,esportsDefaultDisplay} from "./hub-fonts";
import {posterStandings} from "@/lib/esports/standings-poster";
import {posterFontCSS} from "@/lib/esports/poster-fonts";

export function StandingsDownload({data,event}:{data:BmsdCheckpoint;event?:CompletedEsportsEvent}){
 const host=useRef<HTMLSpanElement>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function download(){
  if(!host.current)return;setBusy(true);setError("");
  let mount:HTMLDivElement|undefined;
  try{
   const surface=host.current.closest<HTMLElement>('[data-color-mode]');
   const mode=surface?.dataset.colorMode==='dark'?'dark':'light';
   const accent=normalizeEsportsAccent(getComputedStyle(surface??host.current).getPropertyValue('--es-accent').trim());
   const game=event?.game??(location.pathname.includes('pubg-mobile')?'pubgm':data.winLabel==='Booyah'?'ffmax':'bgmi');
   const officialUrl=game==='bgmi'?'https://www.battlegroundsmobileindia.com/':game==='ffmax'?'https://ff.garena.com/':'https://esports.pubgmobile.com/';
   const {createRoot}=await import('react-dom/client');const {flushSync}=await import('react-dom');const {toBlob}=await import('html-to-image');
   const fontEmbedCSS=await posterFontCSS();
   const outlineResponse=await fetch('/assets/esports/posters/battle-outline-overlay-v6.webp');
   if(!outlineResponse.ok)throw Error('Artwork unavailable');
   const outline=await outlineResponse.blob();
   const outlineUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(outline);});
   const smash=data.smashRule.enabled!==false&&data.day>=data.smashRule.enabledFromDay?data.smashRule:undefined;
   const ordered=posterStandings(data.teams,'ongoing',smash).map(row=>({...row.team,rank:row.rank}));
   for(let start=0;start<data.teams.length;start+=16){
    mount=document.createElement('div');mount.className=`${esportsDefault.variable} ${esportsDefaultDisplay.variable}`;mount.style.cssText='position:fixed;left:-12000px;top:0;width:1080px;--poster-scale:1;pointer-events:none';document.body.append(mount);const root=createRoot(mount);
    mount.style.setProperty('--poster-outline',`url("${outlineUrl}")`);
    mount.style.setProperty('--font-esports-default-display','"Infirals Poster Display"');
    mount.style.setProperty('--font-esports-default','"Infirals Poster UI"');
    mount.style.setProperty('--font-body','"Infirals Poster Body"');
    mount.style.fontFamily='"Infirals Poster Body",Arial,sans-serif';
    const poster:StandingsPosterData={game:game==='bgmi'?'BGMI':game==='ffmax'?'Free Fire MAX':'PUBG Mobile',event:data.event,stage:data.stage,day:data.standingsDay,date:data.standingsDate,afterMatch:data.standingsAfter,teams:ordered.slice(start,start+16),status:event?(event.status==='Ongoing'?'ongoing':'completed'):data.verifiedOn?'completed':'ongoing',winLabel:data.winLabel,eventLogoSrc:event?.logoSrc??data.eventLogoSrc,eventLogoVariants:event?.logoVariants??data.eventLogoVariants,officialUrl,smash};
    try{flushSync(()=>root.render(<><style>{fontEmbedCSS}</style><StandingsPoster data={poster} mode={mode} accent={accent}/></>));await Promise.all([document.fonts.load('400 132px "Infirals Poster Display"'),document.fonts.load('400 20px "Infirals Poster UI"'),document.fonts.load('400 16px "Infirals Poster Body"')]);await Promise.all(Array.from(mount.querySelectorAll('img')).map(img=>{img.loading='eager';return img.decode();}));const blob=await toBlob(mount.querySelector('[data-poster-format]') as HTMLElement,{width:1080,height:1350,pixelRatio:1,cacheBust:false,fontEmbedCSS});if(!blob)throw Error('Export failed');const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${data.id}-standings-${Math.floor(start/16)+1}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}finally{root.unmount();mount.remove();mount=undefined;}
   }
  }catch{setError('Could not download the poster. Please try again.');}finally{mount?.remove();setBusy(false);}
 }
 return <span ref={host}><button type="button" disabled={busy||!data.teams.length} onClick={download}><DownloadSimpleIcon size={18} aria-hidden="true"/>{busy?'Preparing poster…':'Download point table'}</button>{error&&<span role="alert">{error}</span>}</span>;
}

