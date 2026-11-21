import "server-only";
import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {z} from "zod";
import {articleAuthor,articleAuthorLabel} from "./article-permissions.mjs";
import {newEditorArticle,newSection} from "./article-editor-model";
import type {ArticleWorkspace,WorkspaceCommand} from "./article-workspace";

const articleId=z.string().regex(/^local:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
const revision=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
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
};

export function articleMcpServer(actor:string,store:DraftStore,builtInTopics:ArticleWorkspace["topics"]){
  const server=new McpServer({name:"infirals-article-room",version:"1.0.0"});
  const topicsFor=(workspace:ArticleWorkspace)=>[...new Map([...builtInTopics,...workspace.topics].map(topic=>[`${topic.kind}/${topic.id}`,topic])).values()];
  const draftsFor=(workspace:ArticleWorkspace)=>workspace.articles.filter(draft=>
    articleId.safeParse(draft.id).success&&workspace.owners?.[draft.id]===actor&&!workspace.published?.some(row=>row.article.id===draft.id));
  async function run(task:()=>Promise<ReturnType<typeof result>|ReturnType<typeof failure>>){
    try{return await task();}catch(error){
      const code=error instanceof Error?error.message:"";
      if(code==="REVISION_CONFLICT")return failure("The workspace changed. Read your draft again before retrying.");
      if(code==="FORBIDDEN"||code==="AUTHOR_FORBIDDEN")return failure("This account cannot edit that draft.");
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
  server.registerTool("create_article_draft",{
    description:"Create an unpublished draft. Use a topic ID from list_article_drafts. Cite verified sources and leave unsupported claims out.",
    inputSchema:articleFields.extend({kind:z.enum(["news","guide","blog"]),revision}),
    annotations:{destructiveHint:false},
  },({kind,revision,...fields})=>run(()=>saveDraft(revision,fields,{kind})));
  server.registerTool("update_article_draft",{
    description:"Update the supplied fields of your unpublished draft. Providing sections or sources replaces that entire list. Read the draft and use its revision first.",
    inputSchema:articleFields.partial().extend({id:articleId,revision}),
    annotations:{destructiveHint:true},
  },({id,revision,...fields})=>run(()=>saveDraft(revision,fields,{id})));

  async function saveDraft(expectedRevision:number,fields:Partial<z.infer<typeof articleFields>>,target:{id:string}|{kind:"news"|"guide"|"blog"}){
    const workspace=await store.read();
    if(workspace.revision!==expectedRevision)return failure("The workspace changed. Read the draft list again before retrying.");
    const identity={actor,role:"article_editor"};
    const author=articleAuthor(identity,workspace);
    if(!author)return failure("Link your account to an author in Creator Room.");
    const existing="id" in target?draftsFor(workspace).find(row=>row.id===target.id):newEditorArticle(target.kind);
    if(!existing)return failure("Draft unavailable.");
    const topic=topicsFor(workspace).find(row=>row.id===(fields.topic??existing.topic)&&row.kind===existing.kind);
    if(!topic)return failure("Choose a topic for this article type from list_article_drafts.");
    const {sections,sources,...textFields}=fields;
    const draft={
      ...existing,...textFields,author:articleAuthorLabel(author),
      accent:existing.customAccent?existing.accent:topic.accent,
      sections:sections?sections.map(row=>({...newSection(),title:row.title,blocks:[{id:crypto.randomUUID(),type:"text" as const,text:row.body}]})):existing.sections,
      sources:sources?sources.map(row=>({...row,id:crypto.randomUUID()})):existing.sources,
    };
    const saved=await store.save({action:"article",article:draft,revision:expectedRevision});
    return result({id:draft.id,title:draft.title,revision:saved.revision,status:"draft",articleRoom:"/admin/articles"});
  }
  return server;
}
