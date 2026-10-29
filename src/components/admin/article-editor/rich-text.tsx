"use client";

import {useRef} from "react";
import {TextBIcon,TextItalicIcon,LinkIcon,ListBulletsIcon,ListNumbersIcon,CodeIcon,CodeBlockIcon,TableIcon} from "@phosphor-icons/react";
import {AdminButton} from "../admin-ui";
import {articleInlineParts} from "@/lib/content/inline-code.mjs";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import s from "./editor.module.css";

export function RichText({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){
 const input=useRef<HTMLTextAreaElement>(null);
 function insert(before:string,after="",fallback="text"){
  const field=input.current;if(!field)return;const start=field.selectionStart,end=field.selectionEnd;
  const selection=value.slice(start,end)||fallback;
  onChange(value.slice(0,start)+before+selection+after+value.slice(end));
  requestAnimationFrame(()=>{field.focus();field.setSelectionRange(start+before.length,start+before.length+selection.length);});
 }
 return <div className={s.rich}><div className={s.writingBox}><div className={s.toolbar} role="group" aria-label={`${label} formatting`}>
 {([{label:"Bold",icon:TextBIcon,before:"**",after:"**"},{label:"Italic",icon:TextItalicIcon,before:"*",after:"*"},{label:"Link",icon:LinkIcon,before:"[",after:"](https://example.com)",fallback:"Link text"},{label:"Bullets",icon:ListBulletsIcon,before:"\n- ",after:"\n",fallback:"List item"},{label:"Numbered list",icon:ListNumbersIcon,before:"\n1. ",after:"\n",fallback:"List item"},{label:"Inline code",icon:CodeIcon,before:"`",after:"`"},{label:"Code block",icon:CodeBlockIcon,before:"\n```text\n",after:"\n```\n",fallback:"Your command or code"},{label:"Table",icon:TableIcon,before:"\n",after:"\n",fallback:"| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |"}]).map(tool=><AdminButton variant="ghost" key={tool.label} aria-label={tool.label} title={tool.label} icon={tool.icon} onClick={()=>insert(tool.before,tool.after,tool.fallback)}/>)}
 </div><label><span className={s.sr}>{label}</span><textarea ref={input} value={value} rows={10} onChange={event=>onChange(event.target.value)} placeholder="Write your section here…"/></label><div className={s.writingStatus}><span>Markdown formatting</span><span>{value.trim()?value.trim().split(/\s+/).length:0} words</span></div></div><small>Select text to format it. Preview section shows the result.</small></div>;
}
export function RichPreview({value}:{value:string}){
 return <div className={s.richPreview}><Markdown remarkPlugins={[remarkGfm]} skipHtml components={{a:({href,children})=><a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,p:({children})=><p>{typeof children==="string"?articleInlineParts(children).map((part,index)=>part.code?<code key={index}>{part.text}</code>:part.text):children}</p>}}>{value}</Markdown></div>;
}
