"use client";
import {useState} from 'react';
import type {EventTrailer} from '@/lib/esports/types';
import {youtubeVideoId} from '@/lib/esports/youtube';
import live from './bgmi-live-feed.module.css';
export function EventTrailers({event}:{event:{name:string;trailers?:EventTrailer[];trailerUrl?:string}}){
 const [selected,setSelected]=useState('');
 const legacy=event.trailerUrl?youtubeVideoId(event.trailerUrl):null;
 const trailers=event.trailers?.filter(t=>/^[\w-]{11}$/.test(t.videoId))??[];
 const choices=trailers.length?trailers:legacy?[{id:'legacy',videoId:legacy,title:event.name+' trailer',language:'Trailer',channelName:''}]:[];
 const active=choices.find(t=>t.id===selected)??choices[0];if(!active)return null;
 return <section className={live.broadcast} style={{marginTop:24}} aria-label="Event trailer"><div className={live.broadcastHeader}><div><h2>Event trailer</h2><p>{active.channelName||event.name}</p></div><div className={live.languages} role="group" aria-label="Trailer language">{choices.map(t=><button key={t.id} type="button" aria-pressed={t.id===active.id} onClick={()=>setSelected(t.id)}>{t.language}</button>)}</div></div><div className={live.player}><iframe key={active.videoId} src={`https://www.youtube-nocookie.com/embed/${active.videoId}?autoplay=0&playsinline=1&rel=0`} title={`${active.title} · ${active.language}`} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div><div className={live.broadcastFooter}><span><strong>{active.title}</strong></span><a href={`https://www.youtube.com/watch?v=${active.videoId}`} target="_blank" rel="noreferrer">Watch on YouTube</a></div></section>;
}
