import "server-only";
import {contentRecords,draftContentRecords} from "@/content/editorial/records";
import {blogPosts} from "@/content/blog";
import type {Block} from "@/lib/content/types";
import {editorialAssignments} from "@/content/editorial/assignments";
import {istInput,topicAccent,existingArticleAccent,type EditorArticle,type EditorBlock,type EditorCatalog,type EditorImage,type EditorSection} from "./article-editor-model";

export type RoomArticle={id:string;title:string;summary:string;kind:"news"|"guide"|"blog";topic:string;state:string;author:string;date:string|null;path:string|null;body:string;editor?:EditorArticle;publishedEditor?:EditorArticle;pendingChanges?:boolean};
type MediaRow={id?:string;src:string;alt:string;caption?:string;credit?:string;width?:number;height?:number;mobileSrc?:string|null};
const image=(media:MediaRow):EditorImage=>({src:media.src,alt:media.alt,caption:media.caption??"",credit:media.credit??"",...(media.width?{width:media.width}:{}),...(media.height?{height:media.height}:{}),...(media.mobileSrc!==undefined?{mobileSrc:media.mobileSrc}:{})});
const markdownText=(block:Block):string|null=>{
  switch(block.type){
    case "paragraph":return block.text.map(part=>part.href?`[${part.text}](${part.href})`:part.text).join("");
    case "list":return block.items.map((item,index)=>`${block.ordered?`${index+1}.`:"-"} ${item}`).join("\n");
    case "step":return block.text;
    default:return null;
  }
};
/**
 * Projects a native article body into editable sections of typed blocks.
 * Every structured block type survives the round-trip instead of being flattened
 * to markdown, so editing a published article no longer destroys its design.
 */
function sectionsFromBlocks(blocks:Block[],media:EditorImage[],ids:{id:string;src:string}[]):EditorSection[]{
  const rows:EditorSection[]=[];
  let current:EditorSection|undefined,parent:EditorSection|undefined;
  const create=(id:string,title:string):EditorSection=>({id,title,blocks:[],text:"",image:null,placement:"above",children:[]});
  const section=(index:number)=>{if(!current){current=create(`intro-${index}`,"Introduction");rows.push(current);}return current;};
  const push=(target:EditorSection,block:EditorBlock)=>{target.blocks=[...(target.blocks??[]),block];};
  const text=(target:EditorSection,value:string)=>{const blocks=target.blocks??[];const last=blocks.at(-1);if(last?.type==="text")target.blocks=blocks.map((block,index)=>index===blocks.length-1&&block===last?{...block,text:`${block.text}\n\n${value}`.trim()}:block);else target.blocks=[...blocks,{id:`text-${target.id}-${blocks.length}`,type:"text",text:value}]};
  for(const [index,block] of blocks.entries()){
    if(block.type==="heading"||block.type==="step"){
      current=create(block.id,block.title);
      if(block.type==="heading"&&block.level===3&&parent)parent.children.push(current);else{rows.push(current);parent=current;}
      if(block.type==="step")push(current,{id:`step-text-${index}`,type:"text",text:block.text});
      continue;
    }
    const target=section(index);
    switch(block.type){
      case "code":push(target,{id:`code-${index}`,type:"code",caption:block.caption,language:block.language,text:block.text});break;
      case "image":{
        const src=ids.find(pair=>pair.id===block.mediaId)?.src;
        const found=src?media.find(item=>item.src===src):undefined;
        if(found)push(target,{id:`image-${block.mediaId}-${index}`,type:"image",image:found,placement:"above",width:100});
        else text(target,`[Image: ${block.mediaId}]`);
        break;
      }
      case "video":push(target,{id:`video-${index}`,type:"video",provider:"youtube",videoId:block.videoId,title:block.title,caption:""});break;
      case "callout":push(target,{id:`callout-${index}`,type:"callout",tone:"info",title:block.title,text:block.text});break;
      case "table":push(target,{id:`table-${index}`,type:"table",caption:block.caption,columns:block.columns,rows:block.rows,highlightRows:block.rows.flatMap((row,rowIndex)=>row.some(cell=>/^qualified$/i.test(cell.trim()))?[rowIndex]:[])});break;
      case "source":push(target,{id:`source-${block.sourceId}-${index}`,type:"source",sourceId:block.sourceId});break;
      default:{const value=markdownText(block);if(value)text(target,value);}
    }
  }
  return rows;
}
function blockText(block:Block):string{
  switch(block.type){
    case "paragraph":return block.text.map(part=>part.href?`[${part.text}](${part.href})`:part.text).join("");
    case "heading":return `${"#".repeat(block.level)} ${block.title}`;
    case "list":return block.items.map((item,index)=>`${block.ordered?`${index+1}.`:"-"} ${item}`).join("\n");
    case "step":return `## ${block.title}\n${block.text}`;
    case "code":return `\`\`\`${block.language}\n${block.text}\n\`\`\`\n${block.caption}`;
    case "callout":return `> ${block.title}\n> ${block.text}`;
    case "table":return [block.caption,"",`| ${block.columns.join(" | ")} |`,`| ${block.columns.map(()=>"---").join(" | ")} |`,...block.rows.map(row=>`| ${row.join(" | ")} |`)].join("\n");
    case "image":return `[Image: ${block.mediaId}]`;
    case "video":return `https://www.youtube.com/watch?v=${block.videoId}`;
    case "source":return `[Source: ${block.sourceId}]`;
  }
}
/** Explicit editor projection: no approval tokens, identity references or private notes. */
export function articleRoomRecords():RoomArticle[]{
  return [
    ...[...contentRecords,...draftContentRecords.filter(draft=>!contentRecords.some(record=>record.id===draft.id))].map(record=>({
      id:record.id,title:record.title,summary:record.summary,kind:record.kind,topic:record.topic,
      state:record.state,author:record.contributors.filter(person=>person.consent).map(person=>person.name).join(", ")||"Unassigned",
      date:record.updatedAt??record.publishedAt??record.createdAt,
      path:["published","correction"].includes(record.state)?record.canonicalPath:null,
      body:record.body.map(blockText).join("\n\n"),
      editor:{id:record.id,title:record.title,summary:record.summary,kind:record.kind,topic:record.topic,author:record.contributors.filter(person=>person.consent).map(person=>person.name).join(", "),publishedAt:record.publishedAt?istInput(record.publishedAt):"",showPublishedTime:false,coverageDate:record.coverageDate??(record.kind==="news"&&record.publishedAt?istInput(record.publishedAt).slice(0,10):""),coverageFollowsPublish:!record.coverageDate||!!record.publishedAt&&record.coverageDate===istInput(record.publishedAt).slice(0,10),banner:record.media.find(item=>item.id===record.heroId)?image(record.media.find(item=>item.id===record.heroId)!):null,sections:sectionsFromBlocks(record.body,record.media.map(image),record.media),sources:record.sources.map(source=>({id:source.id,title:source.title,url:source.url,publisher:source.publisher})),relatedIds:[...record.relatedIds].slice(0,3),accent:existingArticleAccent(record.id,record.topic),customAccent:false} satisfies EditorArticle,
    })),
    ...blogPosts.map(post=>({id:`blog:${post.slug}`,title:post.title,summary:post.excerpt,kind:"blog" as const,topic:post.topic,state:"published",author:post.author,date:post.published,path:`/blog/${post.slug}`,body:post.sections.map(section=>[`## ${section.title}`,...section.paragraphs.map(p=>p.text),...(section.cards??[]).map(card=>`${card.title}\n${card.body}`)].join("\n\n")).join("\n\n")})),
  ].map(row=>{
    if(row.kind!=="blog")return row;
    const post=blogPosts.find(post=>row.id===`blog:${post.slug}`)!;
    return {...row,editor:{id:row.id,title:row.title,summary:row.summary,kind:row.kind,topic:row.topic.toLowerCase(),author:post.author,publishedAt:post.published.includes("T")?istInput(post.published):`${post.published}T00:00`,showPublishedTime:false,coverageDate:"",coverageFollowsPublish:true,banner:image({src:post.image,alt:post.imageAlt}),sections:post.sections.map(section=>({id:section.id,title:section.title,blocks:[...section.paragraphs.map((paragraph,index):EditorBlock=>({id:`${section.id}-p-${index}`,type:"text",text:paragraph.text})),...(section.cards??[]).map((card,index):EditorBlock=>({id:`${section.id}-card-${index}`,type:"callout",tone:"note",title:card.title,text:card.body})),...(section.image?[{id:`${section.id}-image`,type:"image" as const,image:image(section.image),placement:"above" as const,width:100}]:[])],text:"",image:null,placement:"above" as const,children:[]})),sources:post.sources.map((source,index)=>({id:`source-${index}`,title:source.title,url:source.url,publisher:""})),relatedIds:blogPosts.filter(other=>other.slug!==post.slug).slice(0,3).map(other=>"blog:"+other.slug),accent:topicAccent(row.topic),customAccent:false} satisfies EditorArticle};
  }).sort((a,b)=>(b.date??"").localeCompare(a.date??"")||a.id.localeCompare(b.id));
}

export function articleEditorCatalog():EditorCatalog{
  const records=articleRoomRecords();
  const normalize=(value:string)=>value.toLowerCase().replace(/y+/g,"y");
  const publishedNames=Array.from(new Set(records.map(row=>row.author).filter(name=>name!=="Unassigned")));
  const authors=editorialAssignments.map(person=>publishedNames.find(name=>normalize(name).includes(normalize(person.handle)))??publishedNames.find(name=>name.startsWith(person.name))??`${person.name} (${person.handle})`);
  const media=[...contentRecords,...draftContentRecords].flatMap(record=>record.media.map(item=>image(item))).concat(blogPosts.flatMap(post=>[image({src:post.image,alt:post.imageAlt}),...post.sections.flatMap(section=>section.image?[image(section.image)]:[])]));
  const topics=(["blog","news","guide"] as const).flatMap(kind=>Array.from(new Set(["minecraft","valorant","creator","esports","games",...records.filter(row=>row.kind===kind).map(row=>row.topic.toLowerCase())])).map(id=>({id,label:id==="valorant"?"VALORANT":id[0].toUpperCase()+id.slice(1),kind,accent:topicAccent(id)})));
  return {authors,media:Array.from(new Map(media.map(item=>[item.src,item])).values()),topics};
}

