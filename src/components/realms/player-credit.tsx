"use client";
import Image from "next/image";
import { useState } from "react";
import cachedHeads from "@/content/realms-player-heads.json";
const aliases: Record<string,string> = { NotSofyago:"notsofaygo", ERAwatBGM:"Nizgamer", SOM:"pandu", ProKnight:"proknight0", ARONTEX:"ducky", DevilSpy_:"senpaispider", ROYAL_UNI:"Technoblade", royal__69:"royal__69", Rishabh:"deadpool", DEADPOOL:"deadpool695224", NotDragonSharma:"NDSVW", RKBOSS:"rkboss95yt", Aman:"amann", TOYO:"TOYO444KING", SUNIARAYT:"senpaispider" };
const skinNames = Object.fromEntries(Object.entries(aliases).map(([name,skin])=>[name.toLowerCase(),skin]));
export function PlayerCredit({ name }: { name: string }) {
 const [failed,setFailed] = useState(false);
 const variant = Array.from(name).reduce((sum,char)=>sum+char.charCodeAt(0),0)%cachedHeads.pool.length;
 const cached = (cachedHeads.heads as Record<string,{src:string;generic:boolean}>)[name.toLowerCase()];
 const generic = failed || cached?.generic;
 const source = failed ? cachedHeads.pool[variant] : cached?.src ?? `https://mc-heads.net/avatar/${encodeURIComponent(skinNames[name.toLowerCase()] ?? name)}/48`;
 return <span className="player-chip" title={generic ? `${name} · representative Minecraft skin` : name}><Image src={source} alt="" width={24} height={24} unoptimized onError={()=>setFailed(true)} /><span>{name}</span></span>;
}
