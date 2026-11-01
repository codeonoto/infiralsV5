"use client";

import {blockLimits,calloutTones,type CalloutTone} from "@/lib/admin/article-editor-model";
import {AdminSelect} from "../../admin-controls";
import {AdminField} from "../../admin-ui";
import type {CalloutBlock} from "./block-types";
import b from "./blocks.module.css";

const toneLabels:Record<CalloutTone,string>={info:"Info",tip:"Tip",warning:"Warning",prediction:"Prediction",note:"Note"};

export function CalloutBlockEditor({block,onChange}:{block:CalloutBlock;onChange:(block:CalloutBlock)=>void}){
  return <div className={b.blockFields}>
    <div className={b.twoColumns}>
      <AdminSelect label="Tone" value={block.tone} options={calloutTones.map(tone=>({value:tone,label:toneLabels[tone]}))} onChange={tone=>onChange({...block,tone:tone as CalloutTone})}/>
      <AdminField label="Title (optional)"><input value={block.title} maxLength={blockLimits.calloutTitle} placeholder="Short callout heading" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    </div>
    <AdminField label="Callout text"><textarea rows={3} value={block.text} maxLength={blockLimits.calloutText} placeholder="What should readers take away here?" onChange={event=>onChange({...block,text:event.target.value})}/></AdminField>
  </div>;
}
