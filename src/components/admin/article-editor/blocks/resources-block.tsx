/* eslint-disable @next/next/no-img-element -- Uploaded article logos use the shared media pipeline. */
"use client";

import {PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits,newBlockId,teamLayouts,imageFraming,setImageFraming,resourceLogoStyle,type EditorImage,type EditorResourceItem,type TeamLayout} from "@/lib/admin/article-editor-model";
import {FramingControls} from "../framing-controls";
import {AdminButton,AdminField} from "../../admin-ui";
import {AdminSelect} from "../../admin-controls";
import {ImageField} from "../image-field";
import type {ResourcesBlock} from "./block-types";
import b from "./blocks.module.css";

export function ResourcesBlockEditor({block,onChange,media}:{block:ResourcesBlock;onChange:(block:ResourcesBlock)=>void;media:EditorImage[]}){
  const patch=(id:string,fields:Partial<EditorResourceItem>)=>onChange({...block,items:block.items.map(item=>item.id===id?{...item,...fields}:item)});
  return <div className={b.blockFields}>
    <div className={b.twoColumns}>
      <AdminField label="Block title (optional)"><input value={block.title} maxLength={200} onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
      <AdminSelect label="Link card layout" value={block.layout} options={Object.entries(teamLayouts).map(([value,label])=>({value,label}))} onChange={value=>onChange({...block,layout:value as TeamLayout})}/>
    </div>
    <div className={b.repeatableHeader}><strong>Apps and websites</strong><AdminButton variant="secondary" icon={PlusIcon} disabled={block.items.length>=blockLimits.resourceItems} onClick={()=>onChange({...block,items:[...block.items,{id:newBlockId(),name:"",description:"",logo:null,href:"",label:"Visit website"}]})}>Add link card</AdminButton></div>
    {block.items.map((item,index)=><fieldset className={b.resourceEditor} key={item.id}>
      <legend>Link card {index+1}</legend>
      <div className={b.twoColumns}>
        <AdminField label={`Card ${index+1} name`}><input value={item.name} maxLength={200} placeholder="App or website name" onChange={event=>patch(item.id,{name:event.target.value})}/></AdminField>
        <AdminField label={`Card ${index+1} button text`}><input value={item.label} maxLength={blockLimits.resourceLabel} placeholder="Download, Buy now or Visit website" onChange={event=>patch(item.id,{label:event.target.value})}/></AdminField>
      </div>
      <AdminField label={`Card ${index+1} URL`}><input inputMode="url" value={item.href} maxLength={3000} placeholder="https://…" onChange={event=>patch(item.id,{href:event.target.value})}/></AdminField>
      <AdminField label={`Card ${index+1} description (optional)`}><textarea value={item.description} rows={2} maxLength={blockLimits.resourceDescription} onChange={event=>patch(item.id,{description:event.target.value})}/></AdminField>
      <ImageField label={`Card ${index+1} logo`} value={item.logo} onChange={logo=>patch(item.id,{logo})} media={media}/>
      {item.logo&&<><div className={b.resourceLogoPreview}><img src={item.logo.src} alt={item.logo.alt} style={resourceLogoStyle(item.logo)}/></div><FramingControls label={`card ${index+1} logo`} value={imageFraming(item.logo,"card")} disabled={false} onChange={frame=>patch(item.id,{logo:setImageFraming(item.logo!,"card",frame)})}/><AdminButton variant="ghost" onClick={()=>patch(item.id,{logo:setImageFraming(item.logo!,"card",{x:50,y:50,zoom:1})})}>Reset logo</AdminButton></>}
      <AdminButton variant="ghost" icon={TrashIcon} onClick={()=>onChange({...block,items:block.items.filter(row=>row.id!==item.id)})}>Remove link card {index+1}</AdminButton>
    </fieldset>)}
    <p className={b.hint}>Add the destination URL and the action readers should take. Logos are optional; cards without a logo show the name’s initials.</p>
  </div>;
}
