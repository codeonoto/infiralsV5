"use client";

import {CodeBlockIcon,PlusIcon,TrashIcon,ArrowUpIcon,ArrowDownIcon} from "@phosphor-icons/react";
import type {EditorCodeBlock} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../admin-ui";
import {AdminSelect} from "../admin-controls";
import s from "./editor.module.css";

export function CodeBlocksEditor({blocks,onChange}:{blocks:EditorCodeBlock[];onChange:(blocks:EditorCodeBlock[])=>void}){
  function patch(id:string,fields:Partial<EditorCodeBlock>){onChange(blocks.map(block=>block.id===id?{...block,...fields}:block));}
  function move(index:number,direction:number){const next=[...blocks];[next[index],next[index+direction]]=[next[index+direction],next[index]];onChange(next);}
  return <div className={s.codeBlocksEditor}>
    <header><div><CodeBlockIcon size={19} aria-hidden="true"/><span><strong>Code blocks</strong><small>Add commands or code with a caption and Copy button.</small></span></div><AdminButton variant="secondary" icon={PlusIcon} disabled={blocks.length>=20} onClick={()=>onChange([...blocks,{id:crypto.randomUUID(),caption:"",language:"text",text:""}])}>Add code block</AdminButton></header>
    {blocks.map((block,index)=><fieldset key={block.id} className={s.codeBlockFields}>
      <legend>Code block {index+1}</legend>
      <div className={s.codeBlockActions}><AdminButton variant="ghost" icon={ArrowUpIcon} aria-label={`Move code block ${index+1} up`} disabled={index===0} onClick={()=>move(index,-1)}/><AdminButton variant="ghost" icon={ArrowDownIcon} aria-label={`Move code block ${index+1} down`} disabled={index===blocks.length-1} onClick={()=>move(index,1)}/><AdminButton variant="ghost" icon={TrashIcon} aria-label={`Remove code block ${index+1}`} onClick={()=>onChange(blocks.filter(item=>item.id!==block.id))}/></div>
      <div className={s.codeBlockMeta}><AdminField label="Caption (optional)"><input value={block.caption} maxLength={3000} placeholder="Explain when to run these commands" onChange={event=>patch(block.id,{caption:event.target.value})}/></AdminField><AdminSelect label="Language" value={block.language} options={Array.from(new Set(["text","powershell","bash","shell","javascript","typescript","json","yaml","html","css","sql","python","java","properties",block.language])).filter(Boolean).map(value=>({value,label:value==="text"?"Plain text":value}))} onChange={language=>patch(block.id,{language})}/></div>
      <AdminField label="Code"><textarea className={s.codeInput} rows={6} value={block.text} maxLength={200000} spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="Paste your commands or code here" onChange={event=>patch(block.id,{text:event.target.value})}/></AdminField>
    </fieldset>)}
  </div>;
}
