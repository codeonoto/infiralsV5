"use client";

import {useMemo,useState,type CSSProperties} from "react";
import {ArrowDownIcon,ArrowUpIcon,CaretDownIcon,CaretRightIcon,CopyIcon,DotsSixVerticalIcon,EyeIcon,PlusIcon,StackIcon,TextAlignLeftIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits,moveBlock,newBlock,newSection,removeSection,moveSection,reorderSection,sectionBlocks,updateSection,type ArticleKind,type EditorBlock,type EditorBlockType,type EditorImage,type EditorSection,type EditorSource} from "@/lib/admin/article-editor-model";
import type {RoomArticle} from "@/lib/admin/article-room";
import {AdminBadge,AdminButton,AdminEmpty,AdminField,AdminPanel} from "../admin-ui";
import {AdminSelect} from "../admin-controls";
import {blockIcons,blockLabels,blockSummary} from "./blocks/block-meta";
import {BlockEditor} from "./blocks/block-editor";
import {BlockPalette} from "./blocks/block-palette";
import {buildBlockContext,SectionPreview} from "./section-preview";
import b from "./blocks/blocks.module.css";
import s from "./editor.module.css";

type SectionEntry={row:EditorSection;depth:number;parent:string;index:number;count:number};

type SectionTemplate={id:string;label:string;description:string;build:()=>EditorBlock[]};
const sectionTemplates:SectionTemplate[]=[
  {
    id:"match-report",
    label:"Match report",
    description:"Poster, match facts, result callout and stats",
    build:()=>{
      const poster=newBlock("image") as Extract<EditorBlock,{type:"image"}>; poster.presentation="poster";
      const facts=newBlock("facts") as Extract<EditorBlock,{type:"facts"}>;
      facts.title="Match facts"; facts.items=[{label:"Event",value:""},{label:"Result",value:""},{label:"Maps",value:""},{label:"MVP",value:""}];
      const callout=newBlock("callout") as Extract<EditorBlock,{type:"callout"}>;
      callout.tone="prediction"; callout.title="Result"; callout.text="";
      const stats=newBlock("stats") as Extract<EditorBlock,{type:"stats"}>;
      stats.title="By the numbers"; stats.items=[{label:"",value:"",note:""},{label:"",value:"",note:""}];
      return [poster,facts,callout,stats];
    },
  },
  {
    id:"quick-facts",
    label:"Event quick facts",
    description:"Countdown plus date, venue and format facts",
    build:()=>{
      const countdown=newBlock("countdown") as Extract<EditorBlock,{type:"countdown"}>;
      countdown.title="Event starts in";
      const facts=newBlock("facts") as Extract<EditorBlock,{type:"facts"}>;
      facts.title="Event details"; facts.items=[{label:"Date",value:""},{label:"Venue",value:""},{label:"Prize pool",value:""},{label:"Format",value:""}];
      return [countdown,facts];
    },
  },
  {
    id:"gallery-story",
    label:"Gallery story",
    description:"Photo gallery with a short intro",
    build:()=>{
      const gallery=newBlock("gallery") as Extract<EditorBlock,{type:"gallery"}>;
      const text=newBlock("text");
      return [text,gallery];
    },
  },
  {
    id:"interview",
    label:"Interview",
    description:"Pull quote and interview notes",
    build:()=>{
      const quote=newBlock("quote") as Extract<EditorBlock,{type:"quote"}>;
      const text=newBlock("text");
      return [quote,text];
    },
  },
  {
    id:"reader-poll",
    label:"Reader poll",
    description:"Question with up to six answer options",
    build:()=>{
      const poll=newBlock("poll") as Extract<EditorBlock,{type:"poll"}>;
      poll.question=""; poll.options=[{id:crypto.randomUUID(),label:""},{id:crypto.randomUUID(),label:""}];
      return [poll];
    },
  },
];

export function SectionsEditor({rows,onChange,media,articles,sources,kind,accent,articleId}:{rows:EditorSection[];onChange:(rows:EditorSection[])=>void;media:EditorImage[];articles:RoomArticle[];sources:EditorSource[];kind:ArticleKind;accent:string;articleId:string}){
  const [drag,setDrag]=useState<string|null>(null),[message,setMessage]=useState(""),[selected,setSelected]=useState(rows[0]?.id??""),[preview,setPreview]=useState(false),[collapsed,setCollapsed]=useState<Set<string>>(()=>new Set()),[blockDrag,setBlockDrag]=useState<string|null>(null);
  function flatten(items:EditorSection[],depth=0,parent=""):SectionEntry[]{return items.flatMap((row,index)=>[{row,depth,parent,index,count:items.length},...flatten(row.children,depth+1,row.id)]);}
  const entries=flatten(rows),active=entries.find(item=>item.row.id===selected)??entries[0],row=active?.row;
  const context=useMemo(()=>buildBlockContext(articles,sources,kind),[articles,sources,kind]);
  const blocks=row?(row.blocks??sectionBlocks(row)):[];

  function patch(id:string,fields:Partial<EditorSection>){onChange(updateSection(rows,id,item=>({...item,...fields})));}
  function setSectionBlocks(sectionId:string,next:EditorBlock[]){patch(sectionId,{blocks:next});}
  function add(parent?:EditorSection){const next=newSection();if(parent)patch(parent.id,{children:[...parent.children,next]});else onChange([...rows,next]);setSelected(next.id);setPreview(false);setMessage("Section added.");}
  function remove(){if(!row)return;if(window.confirm(`Delete ${row.title||"this section"}${row.children.length?" and its subsections":""}?`)){onChange(removeSection(rows,row.id));setMessage("Section deleted.");}}
  function toggleCollapsed(id:string){setCollapsed(current=>{const next=new Set(current);if(next.has(id))next.delete(id);else next.add(id);return next;});}
  function addBlock(type:EditorBlockType,section:EditorSection,current:EditorBlock[]){
    if(current.length>=blockLimits.blocksPerSection)return;
    const block=newBlock(type);
    setSectionBlocks(section.id,[...current,block]);
    setCollapsed(value=>{const next=new Set(value);next.delete(block.id);return next;});
    setMessage(`${blockLabels[type]} block added.`);
  }
  function replaceBlock(id:string,next:EditorBlock,section:EditorSection,current:EditorBlock[]){setSectionBlocks(section.id,current.map(block=>block.id===id?next:block));}
  function removeBlock(id:string,section:EditorSection,current:EditorBlock[]){
    const block=current.find(item=>item.id===id);
    setSectionBlocks(section.id,current.filter(item=>item.id!==id));
    if(block)setMessage(`${blockLabels[block.type]} block removed.`);
  }
  function shiftBlock(id:string,direction:number,section:EditorSection,current:EditorBlock[]){setSectionBlocks(section.id,moveBlock(current,id,direction));setMessage("Block moved.");}
  function reorderBlocks(fromId:string,toId:string,section:EditorSection,current:EditorBlock[]){
    if(fromId===toId)return;
    const from=current.findIndex(block=>block.id===fromId),to=current.findIndex(block=>block.id===toId);
    if(from<0||to<0)return;
    const next=[...current];const [moved]=next.splice(from,1);next.splice(to,0,moved);
    setSectionBlocks(section.id,next);setMessage("Block order updated.");
  }
  function applyTemplate(template:SectionTemplate,section:EditorSection,current:EditorBlock[]){
    const room=blockLimits.blocksPerSection-current.length;
    if(room<=0){setMessage("This section is already at its block limit.");return;}
    const added=template.build().slice(0,room);
    setSectionBlocks(section.id,[...current,...added]);
    setCollapsed(value=>{const next=new Set(value);for(const block of added)next.delete(block.id);return next;});
    setMessage(`${template.label} template added - fill in the blank fields.`);
  }
  function duplicateBlock(id:string,section:EditorSection,current:EditorBlock[]){
    const index=current.findIndex(block=>block.id===id);
    if(index<0)return;
    const copy={...structuredClone(current[index]),id:crypto.randomUUID()} as EditorBlock;
    setSectionBlocks(section.id,[...current.slice(0,index+1),copy,...current.slice(index+1)]);
    setMessage(`${blockLabels[copy.type]} block duplicated.`);
  }
  return <>
    <div className={s.workspaceHeading}><div><h2>Build your article</h2></div><div className={s.headingActions}><div className={s.templateChooser}><AdminSelect label="Section template" hideLabel value={undefined} disabled={!row} placeholder="Choose a section template" options={sectionTemplates.map(template=>({value:template.id,label:`${template.label} - ${template.description}`}))} onChange={value=>{const template=sectionTemplates.find(item=>item.id===value);if(template&&row)applyTemplate(template,row,blocks);}}/></div><AdminButton variant="secondary" icon={PlusIcon} onClick={()=>add()}>Add section</AdminButton></div></div>
    <span className={s.sr} role="status">{message}</span>
    <div className={s.sectionWorkspace}>
      <aside className={s.sectionOutline}><header><StackIcon size={18} aria-hidden="true"/><strong>Article outline</strong><AdminBadge>{entries.length}</AdminBadge></header><nav aria-label="Article section outline">{entries.map(item=>{const itemBlocks=sectionBlocks(item.row);return <div key={item.row.id} className={s.outlineRow} data-child={item.depth>0} data-selected={row?.id===item.row.id} onDragOver={event=>{if(drag)event.preventDefault();}} onDrop={event=>{event.preventDefault();event.stopPropagation();if(drag){onChange(reorderSection(rows,drag,item.row.id));setMessage("Section order updated within its group.");}setDrag(null);}}><button className={s.dragHandle} type="button" draggable onDragStart={event=>{setDrag(item.row.id);event.dataTransfer.setData("text/plain",item.row.id);event.dataTransfer.effectAllowed="move";}} onDragEnd={()=>setDrag(null)} aria-label={`Drag ${item.row.title||"untitled section"} to reorder`}><DotsSixVerticalIcon size={17} aria-hidden="true"/></button><button type="button" aria-current={row?.id===item.row.id?"true":undefined} onClick={()=>{setSelected(item.row.id);setPreview(false);}}><small>{item.depth?"Subsection":`Section ${item.index+1}`} - {itemBlocks.length} {itemBlocks.length===1?"block":"blocks"}</small><span>{item.row.title||"Untitled section"}</span></button></div>;})}</nav><AdminButton variant="ghost" icon={PlusIcon} onClick={()=>add()}>Add section</AdminButton></aside>
      {row&&active?<AdminPanel title={active.depth?"Subsection":"Section details"} icon={TextAlignLeftIcon} action={<div className={s.actions}><AdminButton variant="ghost" icon={ArrowUpIcon} disabled={active.index===0} aria-label={`Move ${row.title||"section"} up`} onClick={()=>{onChange(moveSection(rows,row.id,-1));setMessage("Section moved up.");}}/><AdminButton variant="ghost" icon={ArrowDownIcon} disabled={active.index===active.count-1} aria-label={`Move ${row.title||"section"} down`} onClick={()=>{onChange(moveSection(rows,row.id,1));setMessage("Section moved down.");}}/><AdminButton variant="ghost" icon={TrashIcon} aria-label={`Delete ${row.title||"section"}`} onClick={remove}/></div>}><div className={s.stack}>
        <AdminField label={active.depth?"Subsection title":"Section title"}><input className={s.sectionTitleInput} value={row.title} maxLength={500} onChange={event=>patch(row.id,{title:event.target.value})} placeholder="What does this section cover?"/>{!row.title.trim()&&<small className={b.requiredHint}>A section title is required before publishing.</small>}</AdminField>
        <div className={s.descriptionHeader}><strong>Content blocks <AdminBadge>{blocks.length}/{blockLimits.blocksPerSection}</AdminBadge></strong><div className={s.segmented} role="group" aria-label="Section content mode"><button type="button" aria-pressed={!preview} onClick={()=>setPreview(false)}><TextAlignLeftIcon size={14} aria-hidden="true"/>Write</button><button type="button" aria-pressed={preview} onClick={()=>setPreview(true)}><EyeIcon size={14} aria-hidden="true"/>Preview section</button></div></div>
        {preview?<div className={b.sectionPreviewWrap}>
          <div className={b.sectionPreviewBar}><span className={b.sectionPreviewBadge}><EyeIcon size={14} aria-hidden="true"/> Reader preview</span><span className={b.sectionPreviewMeta}>{blocks.length} {blocks.length===1?"block":"blocks"} - public styles</span></div>
          <div className={b.sectionPreviewCanvas} style={{"--preview-content-accent":accent} as CSSProperties}>
            <h3 className={b.sectionPreviewHeading}>{row.title||"Untitled section"}</h3>
            {blocks.length?<SectionPreview section={{...row,blocks}} context={context}/>:<AdminEmpty title="This section is empty" detail="Switch to Write to add blocks." icon={TextAlignLeftIcon}/>}
          </div>
          <p className={b.sectionPreviewNote}>Exact reader typography, spacing and block styling. Images and videos use real media once added.</p>
        </div>:<>
          <ul className={b.blockList}>{blocks.map((block,index)=>{const Icon=blockIcons[block.type],label=blockLabels[block.type],isCollapsed=collapsed.has(block.id),bodyId=`block-body-${block.id}`;return <li key={block.id} className={b.blockCard} data-dragging={blockDrag===block.id} onDragOver={event=>{if(blockDrag)event.preventDefault();}} onDrop={event=>{event.preventDefault();if(blockDrag)reorderBlocks(blockDrag,block.id,row,blocks);setBlockDrag(null);}}>
            <div className={b.blockCardHeader}>
              <button type="button" className={b.blockDragHandle} draggable onDragStart={event=>{setBlockDrag(block.id);event.dataTransfer.setData("text/plain",block.id);event.dataTransfer.effectAllowed="move";}} onDragEnd={()=>setBlockDrag(null)} aria-label={`Drag ${label.toLowerCase()} block ${index+1} to reorder`}><DotsSixVerticalIcon size={16} aria-hidden="true"/></button>
              <button type="button" className={b.iconButton} aria-expanded={!isCollapsed} aria-controls={bodyId} aria-label={`${isCollapsed?"Expand":"Collapse"} ${label.toLowerCase()} block ${index+1}`} onClick={()=>toggleCollapsed(block.id)}>{isCollapsed?<CaretRightIcon size={14} aria-hidden="true"/>:<CaretDownIcon size={14} aria-hidden="true"/>}</button>
              <span className={b.blockHead}><Icon size={18} weight="duotone" aria-hidden="true"/><span><strong className={b.blockTypeLabel}>{label} block</strong><small className={b.blockSummary}>{blockSummary(block)}</small></span></span>
              <span className={b.blockCardActions}>
                <AdminButton variant="ghost" icon={ArrowUpIcon} disabled={index===0} aria-label={`Move ${label.toLowerCase()} block ${index+1} up`} onClick={()=>shiftBlock(block.id,-1,row,blocks)}/>
                <AdminButton variant="ghost" icon={ArrowDownIcon} disabled={index===blocks.length-1} aria-label={`Move ${label.toLowerCase()} block ${index+1} down`} onClick={()=>shiftBlock(block.id,1,row,blocks)}/>
                <AdminButton variant="ghost" icon={CopyIcon} aria-label={`Duplicate ${label.toLowerCase()} block ${index+1}`} onClick={()=>duplicateBlock(block.id,row,blocks)}/>
                <AdminButton variant="ghost" icon={TrashIcon} aria-label={`Remove ${label.toLowerCase()} block ${index+1}`} onClick={()=>removeBlock(block.id,row,blocks)}/>
              </span>
            </div>
            {!isCollapsed&&<div className={b.blockBody} id={bodyId}><BlockEditor block={block} onChange={next=>replaceBlock(block.id,next,row,blocks)} media={media} articles={articles} sources={sources} articleId={articleId}/></div>}
          </li>;})}</ul>
          {!blocks.length&&<div className={b.emptyBlocks}><AdminEmpty title="This section has no blocks yet" detail="Add a text block to start writing, or choose any block from the palette below." icon={TextAlignLeftIcon}/></div>}
          <BlockPalette count={blocks.length} onAdd={type=>addBlock(type,row,blocks)}/>
        </>}
        {active.depth===0&&<div className={s.addSubsection}><span><strong>Add more detail</strong></span><AdminButton variant="secondary" icon={PlusIcon} onClick={()=>add(row)}>Add subsection</AdminButton></div>}
      </div></AdminPanel>:<AdminPanel title="Article sections"><AdminEmpty title="Start your article" detail="Add a section to begin building your outline." icon={StackIcon}/><AdminButton icon={PlusIcon} onClick={()=>add()}>Add section</AdminButton></AdminPanel>}
    </div>
  </>;
}




