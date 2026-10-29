import {newEditorArticle,type ArticleKind,type EditorArticle,type EditorSection,type EditorTopic} from "./article-editor-model";

export const articleImportVersion="infirals.article.v1";
export const articleImportLimit=2*1024*1024;
export function articleImportTemplate(kind:ArticleKind,topics:EditorTopic[]){
  return {
    schema:articleImportVersion,
    _instructions:[
      "Fill the article object for the user's requested subject. Return one valid JSON file in exactly this structure, without surrounding commentary.",
      "Write the article in English. Use only verified information supplied by the user or supported by real sources. Do not invent facts, quotes, tests, authors, dates or source URLs. Ask the user when necessary information is missing.",
      "Use kind blog, news or guide and an exact topic id from _topics for that kind. Fill title, summary, section titles and section text. Section text supports Markdown: paragraphs, bold, links, lists and tables; do not use HTML.",
      "Use codeBlocks for multiline commands or code: each item has caption, language and text. Use single backticks for exact commands, paths, versions, dates and setting labels in prose. Keep section headings as plain text.",
      "Each section has title, text, codeBlocks and children. children contains subsections with the same structure. Use empty arrays when there are no code blocks or subsections. At most 80 sections in total and four levels including the root.",
      "sources contains objects with title, url and publisher. Use real complete http or https URLs. Do not add placeholder sources. Use an empty array if no sources have been provided or verified.",
      "Leave publishedAt and coverageDate empty for the operator to set, unless the user supplied them. publishedAt uses YYYY-MM-DDTHH:mm in India Standard Time; coverageDate uses YYYY-MM-DD. showPublishedTime is false unless explicitly requested. coverageFollowsPublish true keeps News coverage linked to the publication day.",
      "Author, profile details, all images, image captions/credits, framing, related articles and custom accent are selected manually in the editor. Do not add these fields or image URLs to the article object. Do not add article ids, save commands or publishing instructions.",
      "This file is imported as article data only. The operator reviews it before opening the editor; importing does not save or publish it."
    ],
    _topics:topics.map(({kind,id,label})=>({kind,id,label})),
    article:{kind,topic:topics.find(topic=>topic.kind===kind)?.id??"",title:"",summary:"",publishedAt:"",showPublishedTime:false,coverageDate:"",coverageFollowsPublish:true,sections:[{title:"",text:"",codeBlocks:[],children:[]}],sources:[]}
  };
}

type ObjectRow=Record<string,unknown>;
const fail=(message:string):never=>{throw Error(message);};
function object(value:unknown,path:string):ObjectRow{if(!value||typeof value!=="object"||Array.isArray(value))fail(`${path} must be an object.`);return value as ObjectRow;}
function keys(row:ObjectRow,allowed:string[],path:string){const unknown=Object.keys(row).filter(key=>!allowed.includes(key));if(unknown.length)fail(`${path}: unsupported field “${unknown[0]}”. Author and images are selected manually.`);}
function string(value:unknown,path:string,max:number,required=false,preserve=false){if(typeof value!=="string"||value.length>max)fail(`${path} must be text with at most ${max.toLocaleString("en-IN")} characters.`);const result=(value as string).trim();if(required&&!result)fail(`Fill ${path}.`);return preserve?value as string:result;}
function list(value:unknown,path:string,max:number):unknown[]{if(!Array.isArray(value)||value.length>max)fail(`${path} must be an array with at most ${max} items.`);return value as unknown[];}
function flag(value:unknown,path:string,fallback:boolean){if(value===undefined)return fallback;if(typeof value!=="boolean")fail(`${path} must be true or false.`);return value as boolean;}
function validDate(value:string){return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+"+05:30"))&&new Date(Date.parse(value+"+05:30")+330*60000).toISOString().slice(0,16)===value;}

/** Parses data only. Every imported draft gets fresh ids and empty manual fields. */
export function parseArticleImport(input:string,topics:EditorTopic[]):EditorArticle{
  if(new TextEncoder().encode(input).length>articleImportLimit)fail("Use a JSON file smaller than 2 MB.");
  const text=input.trim().replace(/^\uFEFF/,"").replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i,"$1");
  let parsed:unknown;try{parsed=JSON.parse(text);}catch{fail("This is not valid JSON. Upload the filled template or paste only its JSON.");}
  const root=object(parsed,"File"),wrapped=Object.hasOwn(root,"article");
  if(root.schema!==undefined&&root.schema!==articleImportVersion)fail(`Use the ${articleImportVersion} template. This file declares an unsupported schema.`);
  if(wrapped)keys(root,["schema","_instructions","_topics","article"],"File");
  const row=wrapped?object(root.article,"article"):root;
  keys(row,["kind","topic","title","summary","publishedAt","showPublishedTime","coverageDate","coverageFollowsPublish","sections","sources",...(!wrapped?["schema"]:[])],"article");
  if(!["blog","news","guide"].includes(row.kind as string))fail("article.kind must be blog, news or guide.");
  const kind=row.kind as ArticleKind,topicId=string(row.topic,"article.topic",100,true);
  const topic=topics.find(topic=>topic.kind===kind&&topic.id===topicId);
  if(!topic)fail(`Choose an existing ${kind} topic id. Download a fresh template for the current topics.`);
  const publishedAt=row.publishedAt===undefined?"":string(row.publishedAt,"article.publishedAt",30);
  if(publishedAt&&!validDate(publishedAt))fail("article.publishedAt must be a valid YYYY-MM-DDTHH:mm date in IST.");
  const coverageDate=row.coverageDate===undefined?"":string(row.coverageDate,"article.coverageDate",15);
  if(coverageDate&&!validDate(coverageDate+"T00:00"))fail("article.coverageDate must be a valid YYYY-MM-DD date.");
  const base=newEditorArticle(kind);
  let count=0;
  function sections(value:unknown,path:string,depth=0):EditorSection[]{
    const items=list(value,path,80);
    if(depth>3&&items.length)fail("Use at most four section levels.");
    return items.map((value,index)=>{
      if(++count>80)fail("Use at most 80 sections including subsections.");
      const location=`${path}[${index}]`,section=object(value,location);keys(section,["title","text","codeBlocks","children"],location);
      const title=string(section.title,`${location}.title`,500,true),text=string(section.text,`${location}.text`,200000,false,true);
      if(/!\[[^\]]*\]\(/.test(text))fail(`${location}.text contains an image. Add images manually in the editor.`);
      const codeBlocks=list(section.codeBlocks??[],`${location}.codeBlocks`,20).map((value,index)=>{
        const path=`${location}.codeBlocks[${index}]`,block=object(value,path);keys(block,["caption","language","text"],path);
        return {id:crypto.randomUUID(),caption:string(block.caption??"",`${path}.caption`,3000),language:string(block.language??"text",`${path}.language`,100),text:string(block.text,`${path}.text`,200000,true,true)};
      });
      const children=section.children===undefined?[]:sections(section.children,`${location}.children`,depth+1);
      if(!text&&!codeBlocks.length&&!children.length)fail(`Add text or code to ${location}.`);
      return {id:crypto.randomUUID(),title,text,codeBlocks,children,image:null,placement:"above"};
    });
  }
  const rows=sections(row.sections,"article.sections");if(!rows.length)fail("Add at least one section.");
  const sources=list(row.sources??[],"article.sources",40).map((value,index)=>{
    const path=`article.sources[${index}]`,source=object(value,path);keys(source,["title","url","publisher"],path);
    const url=string(source.url,`${path}.url`,3000,true);
    try{const parsed=new URL(url);if(!["http:","https:"].includes(parsed.protocol)||parsed.username||parsed.password)throw Error();}catch{fail(`${path}.url must be a complete http or https URL without credentials.`);}
    return {id:crypto.randomUUID(),title:string(source.title,`${path}.title`,1000,true),url,publisher:string(source.publisher??"",`${path}.publisher`,500)};
  });
  const follows=flag(row.coverageFollowsPublish,"article.coverageFollowsPublish",!coverageDate);
  if(kind==="news"&&coverageDate&&follows&&coverageDate!==publishedAt.slice(0,10))fail("Set coverageFollowsPublish to false to use a different coverageDate.");
  return {...base,title:string(row.title,"article.title",500,true),summary:string(row.summary,"article.summary",5000,true),topic:topicId,accent:topic!.accent,publishedAt,showPublishedTime:flag(row.showPublishedTime,"article.showPublishedTime",false),coverageDate:kind==="news"?(follows?publishedAt.slice(0,10):(coverageDate||publishedAt.slice(0,10))):"",coverageFollowsPublish:follows,sections:rows,sources};
}
