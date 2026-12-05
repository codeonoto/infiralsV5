"use client";
import Image from "next/image";
import { EsportsArtworkImage } from "../esports-artwork-image";
import awardStyles from "./studio-competition-editor.module.css";
import { useState } from "react";
import { PlusIcon,TrashIcon } from "@phosphor-icons/react";
import type { StudioDocument } from "@/lib/esports/studio-model";
import { validateStudioDocument } from "@/lib/esports/studio-model";
import { namedAwardPlayer } from "@/lib/esports/competition-roster";
import { notify } from "@/components/ui/site-toaster";
import { StudioImageField } from "./studio-image-field";
import { StudioDialog } from "./studio-dialog";
import { EsportsSelect } from "../esports-select";
import { setStudioArtwork,studioImageBackgrounds } from "@/lib/esports/studio-artwork";
import s from "./studio.module.css";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid } from "./studio-editor-ui";
export function StudioAwardsEditor({document:d,edit}:{document:StudioDocument;edit:(fn:(d:StudioDocument)=>void)=>void}){
  const [editing,setEditing]=useState<{document:StudioDocument;awardId?:string;rank?:1|2|3}|null>(null),[deleting,setDeleting]=useState<string|null>(null);
  const container=typeof document!=="undefined"?document.querySelector<HTMLElement>("[data-studio-body]"):null;
  const currency=d.event.prizeCurrency??"INR";
  function openAward(id?:string){const next=structuredClone(d),awardId=id??crypto.randomUUID();if(!id)next.event.awards.push({id:awardId,title:"",playerName:"",teamId:next.event.archive!.teams[0]?.id??"",scope:"Tournament",description:"",prizeInr:0});setEditing({document:next,awardId});}
  function update(fn:(v:StudioDocument)=>void){setEditing(old=>{if(!old)return old;const next=structuredClone(old.document);fn(next);return {...old,document:next};});}
  const award=editing?.document.event.awards.find(a=>a.id===editing.awardId),podium=editing?.document.event.podium.find(p=>p.rank===editing.rank);
  function apply(){if(!editing)return;const errors=validateStudioDocument(editing.document);if(award&&(!award.title.trim()||!award.playerName.trim()||!award.teamId))errors.unshift("Enter award title, player and team.");if(errors.length){notify.error(errors[0]);return;}edit(v=>Object.assign(v,editing.document));setEditing(null);}
  const teamOptions=[{value:"choose",label:"Select team"},...d.event.archive!.teams.map(t=>({value:t.id,label:t.name}))];
  const players = (d.event.archive!.teams.find(team => team.id === award?.teamId)?.roster ?? []).filter(player => !player.isStaff);
  const selectedPlayer = award ? namedAwardPlayer(players,award.playerName) : undefined;
  return <><StudioEditorCard title="Final podium" actions={<span>Prizes in {currency}</span>}><div className={s.stageCards}>{([1,2,3] as const).map(rank=>{const p=d.event.podium.find(p=>p.rank===rank);return <section className={s.stageCard} data-rank={rank} key={rank}><div className={s.entityHeader}>{(()=>{const team=d.event.archive!.teams.find(t=>t.id===p?.teamId);return team?.logoSrc?<span className={s.entityLogo} style={{background:team.logoBackground}}><Image src={team.logoSrc} alt="" width={60} height={60} unoptimized/></span>:null;})()}<h3>Place {rank}</h3></div><p>{d.event.archive!.teams.find(t=>t.id===p?.teamId)?.name??"Not selected"}</p><p>{currency} {p?.prizeInr??0}</p><button type="button" onClick={()=>{const next=structuredClone(d);if(!p)next.event.podium.push({id:`${d.event.id}-podium-${rank}`,rank,teamId:"",prizeInr:0});setEditing({document:next,rank});}}>Edit place {rank}</button></section>;})}</div></StudioEditorCard>
  <StudioEditorCard title="MVP & player awards" actions={<StudioEditorButton emphasis="primary" onClick={()=>openAward()}><PlusIcon size={16} aria-hidden="true"/>Add award</StudioEditorButton>}>
    <p>Set the recipient, prize and photo shown on the public Awards tab.</p>
    {d.event.awards.length ? <StudioEditorCardGrid>{d.event.awards.map(a=><StudioEditorCard key={a.id} title={a.title}>
      {a.photoSrc && <EsportsArtworkImage src={a.photoSrc} alt="" width={400} height={225} className={awardStyles.awardPhoto}/>}
      <p>{a.playerName} · {currency} {a.prizeInr}</p>
      <div className={s.actions}><StudioEditorButton onClick={()=>openAward(a.id)}>Edit award</StudioEditorButton>
        <StudioEditorButton emphasis="danger" onClick={()=>setDeleting(a.id)}><TrashIcon size={15} aria-hidden="true"/>Remove award</StudioEditorButton></div>
    </StudioEditorCard>)}</StudioEditorCardGrid> : <p>No player awards added.</p>}
  </StudioEditorCard>
  <StudioEditorCard title="Final checks"><label className={s.check}><input type="checkbox" checked={d.scheduleVerified} onChange={e=>edit(v=>{v.scheduleVerified=e.target.checked;})}/>Covered stages have ended and required results are recorded</label><label className={s.check}><input type="checkbox" checked={d.podiumVerified} onChange={e=>edit(v=>{v.podiumVerified=e.target.checked;})}/>Podium matches the official final order</label><label className={s.check}><input type="checkbox" checked={d.awardsVerified} onChange={e=>edit(v=>{v.awardsVerified=e.target.checked;})}/>Awards verified, including any unannounced awards</label></StudioEditorCard>
  {editing&&<StudioDialog title={award?(d.event.awards.some(row=>row.id===award.id)?"Edit player award":"Add player award"):`Edit podium place ${editing.rank}`} container={container} onClose={()=>setEditing(null)} onApply={apply} applyLabel={award?"Apply award":"Apply podium place"}><StudioEditorCard title={award?"Award details":"Podium placement"}><div className={s.fields}>
    {award&&<><label>Award title<input autoFocus value={award.title} onChange={e=>update(v=>{v.event.awards.find(a=>a.id===award.id)!.title=e.target.value;})}/></label><EsportsSelect label="Award scope" value={award.scope} options={[{value:"Tournament",label:"Tournament"},{value:"Grand Finals",label:"Grand Finals"}]} onValueChange={scope=>update(v=>{v.event.awards.find(a=>a.id===award.id)!.scope=scope as typeof award.scope;})}/></>}
    <EsportsSelect label="Team" value={award?.teamId||podium?.teamId||"choose"} options={teamOptions} onValueChange={id=>update(v=>{if(award)v.event.awards.find(a=>a.id===award.id)!.teamId=id==="choose"?"":id;else v.event.podium.find(p=>p.rank===editing.rank)!.teamId=id==="choose"?"":id;})}/>
    {award && <><EsportsSelect label="Recipient player" menuAppearance="profile" value={selectedPlayer?.id ?? ""} disabled={!players.length}
      options={[{value:"",label:"Enter a recipient name"}, ...players.map(player => ({value:player.id,label:player.name}))]}
      onValueChange={id => update(v => { v.event.awards.find(row => row.id === award.id)!.playerName = players.find(player => player.id === id)?.name ?? ""; })}/>
      <label>Recipient name<input value={award.playerName} onChange={e=>update(v=>{v.event.awards.find(a=>a.id===award.id)!.playerName=e.target.value;})}/></label>
    </>}
    <label>Prize amount ({currency})<input type="number" min={0} step="0.01" value={award?.prizeInr??podium?.prizeInr??0} onChange={e=>update(v=>{if(award)v.event.awards.find(a=>a.id===award.id)!.prizeInr=Number(e.target.value);else v.event.podium.find(p=>p.rank===editing.rank)!.prizeInr=Number(e.target.value);})}/></label>
    {award&&<label className={s.fullField}>Description<textarea value={award.description} onChange={e=>update(v=>{v.event.awards.find(a=>a.id===award.id)!.description=e.target.value;})}/></label>}
  </div></StudioEditorCard><StudioEditorCard title={award?"Award media":"Podium media"}>
    <StudioImageField label={award?"Award photo":"Podium photo"} kind={award?"award":"podium"} eventId={d.event.id} value={award?.photoSrc??podium?.photoSrc} artwork={editing.document.artwork?.[award?"award-"+award.id:"podium-"+editing.rank]} onChange={(src,artwork)=>update(v=>{const key=award?"award-"+award.id:"podium-"+editing.rank;if(award){const a=v.event.awards.find(a=>a.id===award.id)!;a.photoSrc=src;a.photoKind="ceremony";a.photoPosition="center";a.photoComposed=Boolean(src);a.photoBackground=studioImageBackgrounds[artwork?.views.award.background??"none"];}else{const p=v.event.podium.find(p=>p.rank===editing.rank)!;p.photoSrc=src;p.photoKind="photo";p.photoComposed=Boolean(src);p.photoPosition="center";p.playerPhotos=undefined;p.photoBackground=studioImageBackgrounds[artwork?.views.podium.background??"none"];}setStudioArtwork(v,key,artwork);})}/>
  </StudioEditorCard></StudioDialog>}
  {deleting&&<StudioDialog destructive title="Remove award?" container={container} onClose={()=>setDeleting(null)} applyLabel="Remove award" onApply={()=>{edit(v=>{v.event.awards=v.event.awards.filter(a=>a.id!==deleting);});setDeleting(null);}}><p>Remove this award from the draft.</p></StudioDialog>}
  </>;
}
