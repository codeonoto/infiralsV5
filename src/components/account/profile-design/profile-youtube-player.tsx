"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { Popover } from "radix-ui";
import styles from "@/components/ui/music-player.module.css";

type Player = {
  playVideo:()=>void; pauseVideo:()=>void; destroy:()=>void; getIframe:()=>HTMLIFrameElement;
  getCurrentTime:()=>number; getDuration:()=>number; seekTo:(time:number,allowSeekAhead:boolean)=>void;
  setVolume:(volume:number)=>void; setLoop:(loop:boolean)=>void; setShuffle:(shuffle:boolean)=>void;
  nextVideo:()=>void; previousVideo:()=>void;
  getVideoData:()=>{video_id?:string;title?:string;author?:string};
};
type API = {Player:new (element:HTMLElement,options:Record<string,unknown>)=>Player};
let apiPromise:Promise<API>|undefined;
function youtubeAPI() {
  const target=window as Window & {YT?:API;onYouTubeIframeAPIReady?:()=>void};
  if(target.YT?.Player)return Promise.resolve(target.YT);
  if(!apiPromise)apiPromise=new Promise<API>((resolve,reject)=>{
    const previous=target.onYouTubeIframeAPIReady;
    const fail=()=>{apiPromise=undefined;reject(new Error("YouTube could not load."));};
    const timeout=window.setTimeout(fail,15000);
    target.onYouTubeIframeAPIReady=()=>{window.clearTimeout(timeout);previous?.();if(target.YT)resolve(target.YT);else fail();};
    const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";
    script.onerror=()=>{window.clearTimeout(timeout);fail();};document.head.appendChild(script);
  });
  return apiPromise;
}
const format=(time:number)=>`${Math.floor(time/60).toString().padStart(2,"0")}:${Math.floor(time%60).toString().padStart(2,"0")}`;

export function ProfileYouTubePlayer({kind,id,active=true,autoPlay=true}:{kind:string;id:string;active?:boolean;autoPlay?:boolean}) {
  const root=useRef<HTMLDivElement>(null);
  const host=useRef<HTMLDivElement>(null);
  const player=useRef<Player|null>(null);
  const repeatRef=useRef(true);
  const [ready,setReady]=useState(false);
  const [playing,setPlaying]=useState(false);
  const [time,setTime]=useState(0);
  const [duration,setDuration]=useState(0);
  const [volume,setVolume]=useState(100);
  const [repeat,setRepeat]=useState(true);
  const [shuffle,setShuffle]=useState(false);
  const [error,setError]=useState("");
  const [metadata,setMetadata]=useState({id:kind==="youtube_video"?id:"",title:"YouTube music",artist:""});
  const playlist=kind==="youtube_playlist";
  useEffect(()=>{
    if(!active)player.current?.pauseVideo();
  },[active]);
  useEffect(()=>{
    const container=host.current,element=root.current;
    if(!container||!element)return;
    let disposed=false,isReady=false,visible=false,attempted=false;
    let interval:number|undefined;
    const sync=()=>{
      if(disposed||!player.current)return;
      const p=player.current;
      setTime(p.getCurrentTime()||0);setDuration(p.getDuration()||0);
      const data=p.getVideoData();
      if(data.video_id)setMetadata(current=>current.id===data.video_id&&current.title===data.title?current:{id:data.video_id!,title:data.title||"YouTube music",artist:data.author||""});
    };
    const autoplay=()=>{if(!disposed&&active&&autoPlay&&isReady&&visible&&!attempted&&document.visibilityState==="visible"){attempted=true;player.current?.playVideo();}};
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.intersectionRatio>.5;
      if(!element.getClientRects().length)player.current?.pauseVideo();
      autoplay();
    },{threshold:[0,.51,1]});observer.observe(element);
    const visibility=()=>{if(document.visibilityState==="hidden")player.current?.pauseVideo();else autoplay();};
    document.addEventListener("visibilitychange",visibility);
    youtubeAPI().then(api=>{
      if(disposed)return;
      const mount=document.createElement("div");container.appendChild(mount);
      player.current=new api.Player(mount,{
        width:"200",height:"200",videoId:playlist?undefined:id,
        playerVars:{origin:window.location.origin,controls:0,playsinline:1,...(playlist?{listType:"playlist",list:id}:{})},
        events:{
          onReady:()=>{
            if(disposed)return;
            isReady=true;setReady(true);
            const frame=player.current?.getIframe();
            if(frame){frame.title="YouTube playback engine";frame.tabIndex=-1;frame.allow="autoplay; encrypted-media";frame.referrerPolicy="strict-origin-when-cross-origin";}
            player.current?.setVolume(100);if(playlist)player.current?.setLoop(repeatRef.current);sync();autoplay();
          },
          onStateChange:({data}:{data:number})=>{
            if(disposed)return;
            window.clearInterval(interval);setPlaying(data===1);sync();
            if(data===1){setError("");interval=window.setInterval(sync,500);}
            if(data===0&&!playlist&&repeatRef.current&&document.visibilityState==="visible"){player.current?.seekTo(0,true);player.current?.playVideo();}
          },
          onAutoplayBlocked:()=>{if(!disposed)setPlaying(false);},
          onError:()=>{if(!disposed){window.clearInterval(interval);setPlaying(false);setError("This track cannot play here. Try another link.");}},
        },
      });
    }).catch(()=>{if(!disposed)setError("YouTube could not load. Try again later.");});
    return()=>{disposed=true;window.clearInterval(interval);observer.disconnect();document.removeEventListener("visibilitychange",visibility);player.current?.destroy();player.current=null;container.replaceChildren();};
  },[kind,id,playlist,active,autoPlay]);
  const url=playlist?`https://www.youtube.com/playlist?list=${id}`:`https://www.youtube.com/watch?v=${id}`;
  return <div ref={root} className={`${styles.player} ${styles.youtubeCustom}`}>
    <div ref={host} className={styles.youtubeEngine} aria-hidden="true" />
    <div className={styles.song}>
      <div className={styles.record} data-playing={playing} aria-hidden="true">{metadata.id?<Image src={`https://i.ytimg.com/vi/${metadata.id}/hqdefault.jpg`} alt="" width={60} height={60} unoptimized/>:<span className={styles.coverPlaceholder}><Play size={22} aria-hidden="true"/></span>}</div>
      <div className={styles.details}><h3><a href={url} target="_blank" rel="noopener noreferrer">{metadata.title}</a></h3>{metadata.artist&&<p>{metadata.artist}</p>}</div>
      <Popover.Root><Popover.Trigger className={styles.volumeButton} aria-label="Adjust volume">{volume===0?<SpeakerSlash size={14} aria-hidden="true"/>:<SpeakerHigh size={14} aria-hidden="true"/>}</Popover.Trigger><Popover.Portal><Popover.Content className={styles.volumePanel} side="bottom" align="end" sideOffset={6} collisionPadding={12} aria-label="Music volume"><div><span>Volume</span><output>{volume}%</output></div><input aria-label="Music volume" type="range" min={0} max={100} value={volume} onChange={event=>{const next=Number(event.target.value);setVolume(next);player.current?.setVolume(next);}}/><Popover.Arrow className={styles.volumeArrow}/></Popover.Content></Popover.Portal></Popover.Root>
    </div>
    <div className={styles.progress}><span>{format(time)}</span><input aria-label="Seek through song" type="range" min={0} max={duration||1} step={.1} value={Math.min(time,duration)} disabled={!ready||!duration} style={{"--progress":`${duration?time/duration*100:0}%`} as CSSProperties} onChange={event=>{const next=Number(event.target.value);player.current?.seekTo(next,true);setTime(next);}}/><span>{format(duration)}</span></div>
    <div className={styles.controls}>
      <button type="button" aria-label="Shuffle" aria-pressed={shuffle} disabled={!ready||!playlist} onClick={()=>{setShuffle(!shuffle);player.current?.setShuffle(!shuffle);}}><Shuffle size={16} aria-hidden="true"/></button>
      <button type="button" aria-label="Previous song or restart" disabled={!ready} onClick={()=>{if(playlist&&time<3)player.current?.previousVideo();else{player.current?.seekTo(0,true);setTime(0);}}}><SkipBack size={19} weight="fill" aria-hidden="true"/></button>
      <button type="button" className={styles.play} aria-label={playing?"Pause song":"Play song"} disabled={!ready||!active} onClick={()=>{if(playing)player.current?.pauseVideo();else player.current?.playVideo();}}>{playing?<Pause size={21} weight="fill" aria-hidden="true"/>:<Play size={21} weight="fill" aria-hidden="true"/>}</button>
      <button type="button" aria-label="Next song" disabled={!ready||!playlist} onClick={()=>player.current?.nextVideo()}><SkipForward size={19} weight="fill" aria-hidden="true"/></button>
      <button type="button" aria-label={playlist?"Repeat playlist":"Repeat song"} aria-pressed={repeat} onClick={()=>{repeatRef.current=!repeat;setRepeat(!repeat);if(playlist)player.current?.setLoop(!repeat);}}><Repeat size={16} aria-hidden="true"/></button>
    </div>
    {error&&<p className={styles.error} role="alert">{error}</p>}
  </div>;
}
