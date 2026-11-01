"use client";

import {codeLanguages} from "@/lib/admin/article-editor-model";
import {AdminField} from "../../admin-ui";
import {AdminSelect} from "../../admin-controls";
import type {CodeBlockContent} from "./block-types";
import b from "./blocks.module.css";

export function CodeBlockEditor({block,onChange}:{block:CodeBlockContent;onChange:(block:CodeBlockContent)=>void}){
  const options=Array.from(new Set([...codeLanguages,block.language])).filter(Boolean).map(value=>({value,label:value==="text"?"Plain text":value}));
  return <div className={b.blockFields}>
    <div className={b.twoColumns}>
      <AdminField label="Caption (optional)"><input value={block.caption} maxLength={3000} placeholder="Explain when to run this" onChange={event=>onChange({...block,caption:event.target.value})}/></AdminField>
      <AdminSelect label="Language" value={block.language} options={options} onChange={language=>onChange({...block,language})}/>
    </div>
    <AdminField label="Code"><textarea className={b.codeInput} rows={6} value={block.text} maxLength={200000} spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="Paste commands or code here" onChange={event=>onChange({...block,text:event.target.value})}/></AdminField>
    <p className={b.hint}>Readers get a copy button and the approved code-block styling from the article theme.</p>
  </div>;
}
