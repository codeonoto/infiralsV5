"use client";
import Image from "next/image";
import {useState} from "react";
import type {LibraryGame} from "./profile-games-model";

export function ProfileGameImage({game,size=48,className,decorative=true}:{game:Pick<LibraryGame,'name'|'icon'|'art'|'iconTone'>;size?:number;className?:string;decorative?:boolean}){
  const [failed,setFailed]=useState<string[]>([]);
  const sources=[game.icon,game.art].filter((value):value is string=>Boolean(value)&&!value.includes('game-placeholder')&&!failed.includes(value));
  const source=sources[0];
  if(!source)return <span className={className} role={decorative?undefined:'img'} aria-hidden={decorative||undefined} aria-label={decorative?undefined:`${game.name} artwork`} style={{display:'grid',placeItems:'center',aspectRatio:'1',borderRadius:10,background:'var(--profile-control-bg,#e3e6d7)',fontWeight:700}}>{game.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('')}</span>;
  // Only public supplied artwork enters Next's image cache. Protected media and
  // external provider URLs keep their existing delivery/authorization behavior.
  const imageSource=source.startsWith('https://infirals.in/assets/')?source.replace('https://infirals.in',''):source;
  return <Image className={className} src={imageSource} data-logo-tone={source===game.icon?game.iconTone:undefined} data-game-art={source===game.icon?'icon':'cover'} alt={decorative?'':`${game.name} icon`} width={size} height={size} unoptimized={!imageSource.startsWith('/assets/')} onError={()=>setFailed(previous=>[...previous,source])} style={{objectFit:source===game.icon?'contain':'cover',aspectRatio:'1',borderRadius:10,background:'transparent'}}/>;
}
