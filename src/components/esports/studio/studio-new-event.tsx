"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import { EsportsSelect } from "../esports-select";
import { newStudioDocument } from "@/lib/esports/studio-tools";
import { applyStudioEventInput,validateStudioEventInput,type StudioEventInput } from "@/lib/esports/studio-event-plan";
import type { StudioDocument } from "@/lib/esports/studio-model";
import { StudioDateField } from "./studio-date-field";
import { StudioEventLogoInputs } from "./studio-event-logo-fields";
import { StudioEventTags } from "./studio-event-tags";
import { StudioImageField } from "./studio-image-field";
import { replaceStudioArtwork, type StudioArtwork } from "@/lib/esports/studio-artwork";
import s from "./studio.module.css";

const blank=(game:"bgmi"|"pubgm"):StudioEventInput=>({name:"",game,status:"upcoming",startsOn:"",endsOn:"",venue:"",teams:"",finalists:"",stages:"",matches:"",prize:"",teamPrize:"",awardPrize:"",currency:game==="bgmi"?"INR":"USD",series:"",tier:"",organizers:"",source:"",logo:"",banner:""});
export function StudioNewEvent({open,onOpenChange,game,container,templates,onCreate,allowedGames}:{allowedGames?:readonly string[];open:boolean;onOpenChange:(open:boolean)=>void;game:"bgmi"|"pubgm";container:HTMLElement|null;templates:StudioDocument[];onCreate:(d:StudioDocument)=>Promise<boolean>}){
  const [v,setV]=useState(()=>blank(game)),[copyTeams,setCopyTeams]=useState(false),[busy,setBusy]=useState(false);
  const [artwork, setArtwork] = useState<Record<string, StudioArtwork>>();
  const [cardBanner, setCardBanner] = useState<string>();
  const set=<K extends keyof StudioEventInput>(key:K,value:StudioEventInput[K])=>setV(old=>({...old,[key]:value}));
  const slug=(v.game+"-"+v.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")).slice(0,96);
  const countField=(key:"teams"|"finalists"|"stages"|"matches",label:string)=><label key={key}>{label}<input name={key} type="number" min={1} required value={v[key]} onChange={e=>set(key,e.target.value)}/></label>;
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();const errors=validateStudioEventInput(v);if(errors.length){notify.error(errors[0]);e.currentTarget.querySelector<HTMLInputElement>(":invalid")?.focus();return;}
    const base=templates.find(t=>t.event.game===v.game);if(!base){notify.error("No game template is available.");return;}
    if(templates.some(d=>d.event.id===slug)){notify.error("An event with this name already exists. Use a distinct event name.");return;}
    const next=applyStudioEventInput(newStudioDocument(base,{id:slug,name:v.name.trim(),startsOn:v.startsOn,endsOn:v.endsOn,copyTeams}),v);
    next.artwork = artwork;
    next.event.cardBannerSrc = cardBanner;
    setBusy(true);try{if(await onCreate(next)){setV(blank(game));setCopyTeams(false);setArtwork(undefined);setCardBanner(undefined);onOpenChange(false);}}finally{setBusy(false);}
  }
  return <Dialog.Root open={open} onOpenChange={value=>{if(!busy)onOpenChange(value);}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.creationDialog} aria-describedby={undefined}>
    <form noValidate onSubmit={submit}><header className={s.creationHeader}><Dialog.Title>Create event</Dialog.Title><Dialog.Close asChild><button type="button" className={s.iconButton} aria-label="Close event creation"><XIcon size={21} aria-hidden="true"/></button></Dialog.Close></header>
      <div className={s.creationBody}>
        <fieldset><legend>Event identity</legend><div className={s.fields}><div className={s.fullField}><StudioEventTags status={v.status} onStatusChange={value=>set("status",value as StudioDocument["status"])} tags={v.customTags} onChange={tags=>set("customTags",tags)}/></div><label className={s.fullField}>Event name<input name="name" autoFocus required maxLength={180} value={v.name} onChange={e=>set("name",e.target.value)}/></label><EsportsSelect label="Game" value={v.game} onValueChange={value=>set("game",value as "bgmi"|"pubgm")} options={[{value:"bgmi",label:"BGMI"},{value:"pubgm",label:"PUBG Mobile"}].filter(option=>!allowedGames||allowedGames.includes(option.value))}/><label>Event series<input required name="series" value={v.series} placeholder="BMSD / PMGO" onChange={e=>set("series",e.target.value)}/></label><EsportsSelect label="Tier" value={v.tier||"not-set"} onValueChange={value=>set("tier",value==="not-set"?"":value)} options={[{value:"not-set",label:"Choose tier"},...["S-Tier","A-Tier","B-Tier","C-Tier","Unrated"].map(value=>({value,label:value}))]}/><label className={s.fullField}>Organized by<input required name="organizers" value={v.organizers} placeholder="Organizer names, separated by commas" onChange={e=>set("organizers",e.target.value)}/></label></div></fieldset>
        <fieldset><legend>Dates & venue</legend><div className={s.fields}><StudioDateField label="Start date" required name="startsOn" value={v.startsOn} max={v.endsOn||undefined} onChange={value=>set("startsOn",value)}/><StudioDateField label="End date" required name="endsOn" min={v.startsOn||undefined} value={v.endsOn} onChange={value=>set("endsOn",value)}/><label className={s.fullField}>Venue<input required name="venue" value={v.venue} placeholder="Venue, city or Online" onChange={e=>set("venue",e.target.value)}/></label></div></fieldset>
        <fieldset><legend>Tournament numbers</legend><div className={s.fields}>{countField("teams","Participating teams")}{countField("finalists","Finalists")}{countField("stages","Stages")}{countField("matches","Total matches")}</div></fieldset>
        <fieldset><legend>Prize pool</legend><div className={s.fields}><EsportsSelect label="Currency" value={v.currency} onValueChange={value=>set("currency",value as StudioEventInput["currency"])} options={["INR","USD","CNY"].map(value=>({value,label:value}))}/><label>Total prize pool<input required name="prize" type="number" min={0} step="0.01" value={v.prize} onChange={e=>set("prize",e.target.value)}/></label><label>Team prizes<input required name="teamPrize" type="number" min={0} step="0.01" value={v.teamPrize} onChange={e=>set("teamPrize",e.target.value)}/></label><label>Individual awards<input required name="awardPrize" type="number" min={0} step="0.01" value={v.awardPrize} onChange={e=>set("awardPrize",e.target.value)}/></label></div></fieldset>
        <fieldset><legend>Artwork & source</legend><div className={s.fields}>
          <div className={s.fullField}><StudioEventLogoInputs eventId={slug||v.game+"-event"} game={v.game} logo={v.logo}
            variants={v.logoVariants} artwork={artwork} disabled={busy} onChange={(logo, logoVariants, nextArtwork) => {
              setV(old => ({ ...old, logo: logo ?? "", logoVariants })); setArtwork(nextArtwork);
            }}/></div>
          <div className={s.fullField}><StudioImageField label="Event banner" kind="banner" eventId={slug||v.game+"-event"}
            game={v.game} value={v.banner} artwork={artwork?.["event-banner"]} disabled={busy} onChange={(src, image, variants) => {
              set("banner", src); setCardBanner(variants?.card);
              setArtwork(old => replaceStudioArtwork(old, "event-banner", image));
            }}/></div>
          <label className={s.fullField}>Official event / results source<input type="url" name="source" value={v.source} placeholder="https://" onChange={e=>set("source",e.target.value)}/></label>
        </div><label className={s.check}><input type="checkbox" checked={copyTeams} onChange={e=>setCopyTeams(e.target.checked)}/>Copy this game’s existing team list</label></fieldset>
      </div><footer className={s.creationFooter}><Dialog.Close asChild><button type="button" disabled={busy}>Cancel</button></Dialog.Close><button type="submit" className={s.primary} disabled={busy}>{busy?"Creating…":"Create event"}</button></footer>
    </form>
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
