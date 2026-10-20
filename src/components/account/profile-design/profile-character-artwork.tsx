"use client";
import Image from "next/image";
import {useState} from "react";
import {ProfileLoadingIndicator} from "./profile-panel-states";
export function ProfileCharacterArtwork({src,alt}:{src:string;alt:string}){
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false);
 return <><Image src={src} alt={alt} width={220} height={350} unoptimized onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>{!loaded&&!failed&&<span style={{position:"absolute",inset:0,display:"grid",placeItems:"center",pointerEvents:"none"}}><ProfileLoadingIndicator compact label="Loading character…"/></span>}{failed&&<span role="status">Image unavailable</span>}</>;
}
