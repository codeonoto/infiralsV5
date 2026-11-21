import "server-only";
import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {z} from "zod";
import {articleAuthor,articleAuthorLabel} from "./article-permissions.mjs";
import {articleImages,autoUpdateStamp,newEditorArticle,newSection,sectionBlocks,sectionImages,type EditorArticle,type EditorBlock,type EditorImage,type EditorSection} from "./article-editor-model";
import {validEditorBlock} from "./article-preview-store";
import type {ArticleMediaItem} from "./article-media-library";
import type {ArticleWorkspace,WorkspaceCommand} from "./article-workspace";

const articleId=z.string().regex(/^local:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
const revision=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const itemId=z.string().min(1).max(150);
const draftVersion={id:articleId,revision};
export const maxArticleMcpImageBytes=4*1024*1024;
const encodedImage=z.string().min(4).max(4*Math.ceil(maxArticleMcpImageBytes/3));
const mediaInput=z.discriminatedUnion("type",[
  z.object({type:z.literal("library"),src:z.string().min(1).max(3000)}),
  z.object({type:z.literal("upload"),base64:encodedImage,name:z.string().trim().min(1).max(300)}),
]);
const sourceUrl=z.string().max(3000).refine(value=>{
  try{const url=new URL(value);return ["https:","http:"].includes(url.protocol)&&!url.username&&!url.password;}
  catch{return false;}
},"Use an HTTP or HTTPS source URL.");
const articleFields=z.object({
  title:z.string().trim().min(1).max(250),
  summary:z.string().trim().min(1).max(600),
  topic:z.string().min(1).max(100),
  sections:z.array(z.object({title:z.string().max(200),body:z.string().trim().min(1).max(16000)})).min(1).max(24),
  sources:z.array(z.object({title:z.string().trim().min(1).max(250),url:sourceUrl,publisher:z.string().max(250)})).max(24),
});
const result=(value:Record<string,unknown>)=>({content:[{type:"text" as const,text:JSON.stringify(value)}],structuredContent:value});
const failure=(message:string)=>({isError:true,content:[{type:"text" as const,text:message}]});

type DraftStore={
  read:()=>Promise<ArticleWorkspace>;
  save:(command:Extract<WorkspaceCommand,{action:"article"}>)=>Promise<ArticleWorkspace>;
  media:()=>Promise<ArticleMediaItem[]>;
  upload:(bytes:Buffer)=>Promise<string>;
};

function findSection(rows:EditorSection[],id:string):EditorSection|undefined{
  for(const row of rows){
    if(row.id===id)return row;
    const child=findSection(row.children,id);
    if(child)return child;
  }
}

function editSection(rows:EditorSection[],id:string,edit:(row:EditorSection)=>EditorSection):EditorSection[]{
  return rows.map(row=>row.id===id?edit(row):{...row,children:editSection(row.children,id,edit)});
}

function blockImages(block:EditorBlock){
  if(block.type==="teams")return block.items.map(item=>item.logo).filter(Boolean);
  return sectionImages({...newSection(),blocks:[block]})
    .flatMap(image=>image?.mobileSrc?[image.src,image.mobileSrc]:image?[image.src]:[]);
}

export function articleMcpServer(actor:string,store:DraftStore,builtInTopics:ArticleWorkspace["topics"],role:"owner"|"article_editor"="article_editor"){
  const server=new McpServer({name:"infirals-article-room",version:"1.1.0"});
  const owner=role==="owner";
  const topicsFor=(workspace:ArticleWorkspace)=>[...new Map([...builtInTopics,...workspace.topics].map(topic=>[`${topic.kind}/${topic.id}`,topic])).values()];
  const draftsFor=(workspace:ArticleWorkspace)=>workspace.articles.filter(draft=>
    articleId.safeParse(draft.id).success&&workspace.owners?.[draft.id]===actor&&!workspace.published?.some(row=>row.article.id===draft.id));
  async function run(task:()=>Promise<ReturnType<typeof result>|ReturnType<typeof failure>>){
    try{return await task();}catch(error){
      const code=error instanceof Error?error.message:"";
      if(code==="REVISION_CONFLICT")return failure("The workspace changed. Read your draft again before retrying.");
      if(code==="FORBIDDEN"||code==="AUTHOR_FORBIDDEN")return failure("This account cannot edit that draft.");
      if(code==="INVALID_COMMAND")return failure("The edit exceeds Article Room limits or contains an invalid field.");
      return failure("Article Room could not complete the request. Check the workspace before retrying.");
    }
  }
  server.registerTool("list_article_drafts",{
    description:"List your unpublished Article Room drafts and valid topics. Returns the current workspace revision.",
    inputSchema:z.object({offset:z.number().int().min(0).max(10000).default(0)}),
    annotations:{readOnlyHint:true},
  },({offset})=>run(async()=>{
    const workspace=await store.read(),drafts=draftsFor(workspace),page=drafts.slice(offset,offset+25);
    return result({revision:workspace.revision,topics:topicsFor(workspace).map(({id,label,kind})=>({id,label,kind})),
      drafts:page.map(({id,title,summary,kind,topic})=>({id,title,summary,kind,topic})),nextOffset:offset+page.length<drafts.length?offset+page.length:null});
  }));
  server.registerTool("read_article_draft",{
    description:"Read one of your unpublished drafts with its workspace revision.",
    inputSchema:z.object({id:articleId}),
    annotations:{readOnlyHint:true},
  },({id})=>run(async()=>{
    const workspace=await store.read(),draft=draftsFor(workspace).find(row=>row.id===id);
    return draft?result({revision:workspace.revision,draft}):failure("Draft unavailable.");
  }));
  if(owner)server.registerTool("list_article_authors",{
    description:"Find saved Creator Room authors. Use an author ID from these results to set the byline of a new draft.",
    inputSchema:z.object({query:z.string().trim().max(120).default(""),offset:z.number().int().min(0).max(10000).default(0)}),
    annotations:{readOnlyHint:true},
  },({query,offset})=>run(async()=>{
    const search=query.toLowerCase();
    const {authors=[]}=await store.read();
    const matches=authors.filter(author=>articleAuthorLabel(author).toLowerCase().includes(search));
    const page=matches.slice(offset,offset+25);
    return result({authors:page.map(author=>({id:author.id,name:author.name,gamertag:author.gamertag})),
      nextOffset:offset+page.length<matches.length?offset+page.length:null});
  }));
  server.registerTool("create_article_draft",{
    description:owner
      ?"Create an unpublished draft. Choose an author ID from list_article_authors and a topic ID from list_article_drafts. Cite verified sources."
      :"Create an unpublished draft. Use a topic ID from list_article_drafts. Cite verified sources and leave unsupported claims out.",
    inputSchema:articleFields.extend({kind:z.enum(["news","guide","blog"]),revision,authorId:owner?z.string().min(1).max(600):z.never().optional()}),
    annotations:{destructiveHint:false},
  },({kind,revision,authorId,...fields})=>run(()=>saveDraft(revision,fields,{kind,authorId})));
  server.registerTool("update_article_draft",{
    description:"Update the supplied fields of your unpublished draft. Providing sections or sources replaces that entire list. Read the draft and use its revision first.",
    inputSchema:articleFields.partial().extend({id:articleId,revision}),
    annotations:{destructiveHint:true},
  },({id,revision,...fields})=>run(()=>saveDraft(revision,fields,{id})));

  server.registerTool("list_article_media",{
    description:"Search the Article Room media library for images this contributor can use.",
    inputSchema:z.object({query:z.string().trim().max(120).default(""),offset:z.number().int().min(0).max(800).default(0)}),
    annotations:{readOnlyHint:true},
  },({query,offset})=>run(async()=>{
    const search=query.toLowerCase();
    const items=(await store.media()).filter(item=>!search||[item.name,item.alt,item.caption,item.credit].some(field=>field.toLowerCase().includes(search)));
    const page=items.slice(offset,offset+25);
    return result({items:page,nextOffset:offset+page.length<items.length?offset+page.length:null});
  }));

  server.registerTool("set_article_image",{
    description:"Set the draft cover or append an inline image to an existing section. Pick a library image or supply a PNG, JPEG, WebP or AVIF file as raw base64 (max 4 MiB). Use update_article_block to change an existing inline image.",
    inputSchema:z.object({...draftVersion,sectionId:itemId.optional(),image:mediaInput,
      alt:z.string().trim().min(1).max(2000),caption:z.string().max(3000).optional(),credit:z.string().max(2000).optional()}),
    annotations:{destructiveHint:true},
  },({id,revision,sectionId,image,alt,caption,credit})=>run(()=>editDraft(id,revision,async draft=>{
    if(sectionId&&!findSection(draft.sections,sectionId))return failure("Section unavailable.");
    let savedImage:EditorImage;
    if(image.type==="library"){
      const item=(await store.media()).find(item=>item.src===image.src);
      if(!item)return failure("Choose a media item from list_article_media.");
      savedImage={src:item.src,name:item.name,width:item.width,height:item.height,
        alt,caption:caption??item.caption,credit:credit??item.credit};
    }else{
      const bytes=Buffer.from(image.base64,"base64");
      if(!bytes.length||bytes.length>maxArticleMcpImageBytes||bytes.toString("base64")!==image.base64)return failure("Use a valid base64 image of up to 4 MiB.");
      let src:string;
      try{src=await store.upload(bytes);}catch{return failure("The image could not be stored. Check the file format and try again.");}
      savedImage={src,name:image.name,alt,caption:caption??"",credit:credit??""};
    }
    if(!sectionId)return {...draft,banner:savedImage};
    const block:EditorBlock={id:crypto.randomUUID(),type:"image",image:savedImage,placement:"above",width:100};
    return {...draft,sections:editSection(draft.sections,sectionId,row=>({...row,blocks:[...sectionBlocks(row),block]}))};
  })));

  server.registerTool("update_article_block",{
    description:"Append or replace one native Article Room block in an existing section. Read the draft first for section and block IDs. Pass a complete block object with its type and fields; the server assigns its ID. Use library or draft image URLs for media blocks.",
    inputSchema:z.object({...draftVersion,sectionId:itemId,blockId:itemId.optional(),
      block:z.record(z.string().min(1).max(60),z.unknown())}),
    annotations:{destructiveHint:true},
  },({id,revision,sectionId,blockId,block})=>run(()=>editDraft(id,revision,async draft=>{
    const section=findSection(draft.sections,sectionId);
    if(!section)return failure("Section unavailable.");
    const blocks=sectionBlocks(section);
    if(blockId&&!blocks.some(row=>row.id===blockId))return failure("Block unavailable.");
    const next={...block,id:blockId??crypto.randomUUID()};
    if(!validEditorBlock(next)||((next.type==="gallery"||next.type==="slideshow")&&next.images.some(image=>!image)))
      return failure("Provide a valid Article Room block.");
    const images=blockImages(next);
    if(images.length){
      const allowed=new Set([...articleImages(draft).flatMap(image=>image?[image.src,image.mobileSrc]:[]),...(await store.media()).map(item=>item.src)]);
      if(images.some(src=>!allowed.has(src)))return failure("Use an image from the draft or from list_article_media.");
    }
    return {...draft,sections:editSection(draft.sections,sectionId,row=>({...row,
      blocks:blockId?blocks.map(old=>old.id===blockId?next:old):[...blocks,next]}))};
  })));

  async function editDraft(id:string,expectedRevision:number,edit:(draft:EditorArticle)=>Promise<EditorArticle|ReturnType<typeof failure>>){
    const workspace=await store.read();
    if(workspace.revision!==expectedRevision)return failure("The workspace changed. Read your draft again before retrying.");
    const draft=draftsFor(workspace).find(row=>row.id===id);
    const author=owner?draft?.author:contributorByline(workspace);
    if(!draft||!author)return failure("Draft unavailable.");
    const next=await edit(draft);
    if("isError" in next)return next;
    return recordDraft(expectedRevision,{...next,author});
  }

  async function recordDraft(expectedRevision:number,draft:EditorArticle){
    const saved=await store.save({action:"article",article:autoUpdateStamp(draft),revision:expectedRevision});
    return result({id:draft.id,title:draft.title,author:draft.author,revision:saved.revision,status:"draft",articleRoom:"/admin/articles"});
  }

  function contributorByline(workspace:ArticleWorkspace){
    const author=articleAuthor({actor,role},workspace);
    return author?articleAuthorLabel(author):null;
  }

  async function saveDraft(expectedRevision:number,fields:Partial<z.infer<typeof articleFields>>,target:{id:string}|{kind:"news"|"guide"|"blog";authorId?:string}){
    const workspace=await store.read();
    if(workspace.revision!==expectedRevision)return failure("The workspace changed. Read the draft list again before retrying.");
    const existing="id" in target?draftsFor(workspace).find(row=>row.id===target.id):newEditorArticle(target.kind);
    if(!existing)return failure("Draft unavailable.");
    const selected=owner&&"authorId" in target?workspace.authors?.find(row=>row.id===target.authorId):undefined;
    const author=owner?("id" in target?existing.author:selected?articleAuthorLabel(selected):null):contributorByline(workspace);
    if(!author)return failure(owner?"Choose a saved author from list_article_authors.":"Link your account to an author in Creator Room.");
    const topic=topicsFor(workspace).find(row=>row.id===(fields.topic??existing.topic)&&row.kind===existing.kind);
    if(!topic)return failure("Choose a topic for this article type from list_article_drafts.");
    const {sections,sources,...textFields}=fields;
    const draft={
      ...existing,...textFields,author,
      accent:existing.customAccent?existing.accent:topic.accent,
      sections:sections?sections.map(row=>({...newSection(),title:row.title,blocks:[{id:crypto.randomUUID(),type:"text" as const,text:row.body}]})):existing.sections,
      sources:sources?sources.map(row=>({...row,id:crypto.randomUUID()})):existing.sources,
    };
    return recordDraft(expectedRevision,draft);
  }
  return server;
}
