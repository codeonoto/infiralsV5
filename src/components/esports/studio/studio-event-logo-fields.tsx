"use client";
import type { StudioDocument } from "@/lib/esports/studio-model";
import { setStudioArtwork,studioImageBackgrounds } from "@/lib/esports/studio-artwork";
import { StudioImageField } from "./studio-image-field";
import s from "./studio.module.css";

export function StudioEventLogoFields({document:d,edit}:{document:StudioDocument;edit:(fn:(d:StudioDocument)=>void)=>void}) {
  const dual=Boolean(d.event.logoVariants);
  return <><label className={s.check}><input type="checkbox" checked={dual} onChange={e=>edit(v=>{if(e.target.checked)v.event.logoVariants={light:v.event.logoSrc??"",dark:v.event.logoSrc??""};else delete v.event.logoVariants;})}/>Upload 2 logo variants</label>{dual?(["light","dark"] as const).map(mode=><StudioImageField key={mode} label={`Event logo for ${mode} mode`} eventId={d.event.id} value={d.event.logoVariants?.[mode]} artwork={d.artwork?.[`event-logo-${mode}`]} onChange={(src,artwork)=>edit(v=>{v.event.logoVariants??={light:v.event.logoSrc??"",dark:v.event.logoSrc??""};v.event.logoVariants[mode]=src;if(mode==="light")v.event.logoSrc=src;setStudioArtwork(v,`event-logo-${mode}`,artwork);})}/>):<StudioImageField label="Event logo" eventId={d.event.id} value={d.event.logoSrc} background={d.event.logoBackground} artwork={d.artwork?.['event-logo']} onChange={(src,artwork)=>edit(v=>{v.event.logoSrc=src;v.event.logoBackground=studioImageBackgrounds[artwork?.views.logo.background??"none"];setStudioArtwork(v,'event-logo',artwork);})}/>}</>;
}
