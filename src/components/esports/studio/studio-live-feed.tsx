"use client";

import { useMemo } from "react";
import { studioFeed,type StudioDocument,type StudioRecord } from "@/lib/esports/studio-model";
import { studioFeedEnabled,studioFeedBadgeEnabled } from "@/lib/esports/studio-live-feed";
import { PubgmOfficialFeedCard } from "../pubgm-official-feed";
import { EsportsSelect } from "../esports-select";
import { StudioEditorButton, StudioEditorCard } from "./studio-editor-ui";
import s from "./studio.module.css";

export function StudioLiveFeed({document:d,record,edit,now,showPreview=true}:{document:StudioDocument;record?:StudioRecord;edit:(fn:(value:StudioDocument)=>void)=>void;now:number;showPreview?:boolean}) {
  const enabled=studioFeedEnabled(d),badge=studioFeedBadgeEnabled(d),stageId=d.liveFeed?.stageId??d.stageId;
  const feed=useMemo(()=>{
    const value=studioFeed({...d,stageId},record?.updatedAt??new Date(now).toISOString(),now);
    value.lastImportedAt=record?.updatedAt;
    return value;
  },[d,stageId,record?.updatedAt,now]);

  return <>
    <StudioEditorCard title="Live Feed controls">
      <div className={s.feedControls}><div><h3>Show on Live Feed</h3><div className={s.feedToggle} role="group" aria-label="Show on Live Feed"><StudioEditorButton aria-pressed={enabled} disabled={d.status!=="ongoing"} title={d.status!=="ongoing"?"Available while the event is Ongoing":undefined} onClick={()=>{if(!enabled)edit(value=>{value.liveFeed={...value.liveFeed,enabled:true,stageId};});}}>Show</StudioEditorButton><StudioEditorButton aria-pressed={!enabled} onClick={()=>{if(enabled)edit(value=>{value.liveFeed={enabled:false,stageId,showLiveBadge:false};});}}>Hide</StudioEditorButton></div></div></div>
      <div className={s.feedControls}><div><h3>Show live badge</h3><div className={s.feedToggle} role="group" aria-label="Show live badge"><StudioEditorButton aria-pressed={badge} disabled={!enabled} title={!enabled?"Enable Show on Live Feed first":undefined} onClick={()=>{if(!badge)edit(value=>{value.liveFeed={enabled,stageId,showLiveBadge:true};});}}>Show</StudioEditorButton><StudioEditorButton aria-pressed={!badge} onClick={()=>{if(badge)edit(value=>{value.liveFeed={enabled,stageId,showLiveBadge:false};});}}>Hide</StudioEditorButton></div></div></div>
      <div className={s.stagePicker}><EsportsSelect label="Live Feed stage" value={stageId} options={d.event.archive!.stages.map(stage=>({value:stage.id,label:stage.name}))} onValueChange={id=>{if(id!==stageId)edit(value=>{value.liveFeed={...value.liveFeed,enabled,stageId:id};});}}/></div>
    </StudioEditorCard>
    {showPreview&&<StudioEditorCard title="Live Feed preview"><PubgmOfficialFeedCard feed={feed} preview/></StudioEditorCard>}
  </>;
}
