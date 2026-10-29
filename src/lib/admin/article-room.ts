import "server-only";
import {contentRecords,draftContentRecords} from "@/content/editorial/records";
import {blogPosts} from "@/content/blog";
import type {Block} from "@/lib/content/types";
import {editorialAssignments} from "@/content/editorial/assignments";
import {istInput,topicAccent,existingArticleAccent,type EditorArticle,type EditorCatalog,type EditorImage,type EditorSection} from "./article-editor-model";

export type RoomArticle={id:string;title:string;summary:string;kind:"news"|"guide"|"blog";topic:string;state:string;author:string;date:string|null;path:string|null;body:string;editor?:EditorArticle;publishedEditor?:EditorArticle;pendingChanges?:boolean};
const image=(media:{src:string;alt:string;caption?:string;credit?:string}):EditorImage=>({src:media.src,alt:media.alt,caption:media.caption??"",credit:media.credit??""});
function sectionsFromBlocks(blocks:Block[],media:EditorImage[],ids:{id:string;src:string}[]):EditorSection[]{
  const rows:EditorSection[]=[];let current:EditorSection|undefined,parent:EditorSection|undefined;
  for(const [index,block] of blocks.entries()){
    if(block.type==="heading"||block.type==="step"){
      current={id:block.id,title:block.title,text:block.type==="step"?block.text:"",image:null,placement:"above",children:[]};
      if(block.type==="heading"&&block.level===3&&parent)parent.children.push(current);else{rows.push(current);parent=current;}
    }else{
      if(!current){current={id:`intro-${index}`,title:"Introduction",text:"",image:null,placement:"above",children:[]};rows.push(current);}
      if(block.type==="code")current.codeBlocks=[...(current.codeBlocks??[]),{id:`code-${index}`,caption:block.caption,language:block.language,text:block.text}];
      else if(block.type==="image"&&!current.image){const found=ids.find(item=>item.id===block.mediaId);current.image=media.find(item=>item.src===found?.src)??null;}
      else current.text+=(current.text?"\n\n":"")+blockText(block);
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
    return {...row,editor:{id:row.id,title:row.title,summary:row.summary,kind:row.kind,topic:row.topic.toLowerCase(),author:post.author,publishedAt:post.published.includes("T")?istInput(post.published):`${post.published}T00:00`,showPublishedTime:false,coverageDate:"",coverageFollowsPublish:true,banner:image({src:post.image,alt:post.imageAlt}),sections:post.sections.map(section=>({id:section.id,title:section.title,text:[...section.paragraphs.map(p=>p.text),...(section.cards??[]).map(card=>`### ${card.title}\n\n${card.body}`)].join("\n\n"),image:section.image?image(section.image):null,placement:"above" as const,children:[]})),sources:post.sources.map((source,index)=>({id:`source-${index}`,title:source.title,url:source.url,publisher:""})),relatedIds:blogPosts.filter(other=>other.slug!==post.slug).slice(0,3).map(other=>"blog:"+other.slug),accent:topicAccent(row.topic),customAccent:false} satisfies EditorArticle};
  }).sort((a,b)=>(b.date??"").localeCompare(a.date??"")||a.id.localeCompare(b.id));
}

export function articleEditorCatalog():EditorCatalog{
  const records=articleRoomRecords();
  const normalize=(value:string)=>value.toLowerCase().replace(/y+/g,"y");
  const publishedNames=Array.from(new Set(records.map(row=>row.author).filter(name=>name!=="Unassigned")));
  const authors=editorialAssignments.map(person=>publishedNames.find(name=>normalize(name).includes(normalize(person.handle)))??publishedNames.find(name=>name.startsWith(person.name))??`${person.name} (${person.handle})`);
  const media=[...contentRecords,...draftContentRecords].flatMap(record=>record.media.map(image)).concat(blogPosts.flatMap(post=>[image({src:post.image,alt:post.imageAlt}),...post.sections.flatMap(section=>section.image?[image(section.image)]:[])]));
  const topics=(["blog","news","guide"] as const).flatMap(kind=>Array.from(new Set(["minecraft","valorant","creator","esports","games",...records.filter(row=>row.kind===kind).map(row=>row.topic.toLowerCase())])).map(id=>({id,label:id==="valorant"?"VALORANT":id[0].toUpperCase()+id.slice(1),kind,accent:topicAccent(id)})));
  return {authors,media:Array.from(new Map(media.map(item=>[item.src,item])).values()),topics};
}
