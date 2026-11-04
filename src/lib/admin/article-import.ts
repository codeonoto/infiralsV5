import {blockLimits,codeLanguages,calloutTones,newEditorArticle,type ArticleKind,type CalloutTone,type EditorBlock,type EditorArticle,type EditorSection,type EditorTopic} from "./article-editor-model";

export const articleImportVersion="infirals.article.v2";
export const articleImportLegacyVersion="infirals.article.v1";
export const articleImportLimit=3*1024*1024;
/** The live Modern Warfare 4 launch article is the minimum-length reference. */
export const articleImportReferenceUrl="https://infirals.in/news/games/modern-warfare-4-launch";
export const articleImportReferenceWords=696;
export const articleImportMinimumWords=700;
export const articleImportMaximumWords=5000;

const blockGuide={
  text:{shape:{type:"text",text:"Markdown paragraphs"}},
  quote:{shape:{type:"quote",text:"Quote",attribution:"Person",role:"Role (optional)",sourceUrl:"https://... (optional)"}},
  callout:{shape:{type:"callout",tone:"info | tip | warning | prediction | note",title:"Short heading",text:"Body"}},
  table:{shape:{type:"table",caption:"Table caption",columns:["Column A","Column B"],rows:[["Cell","Cell"]],highlightRows:[0]}},
  video:{shape:{type:"video",provider:"youtube",videoId:"11-character id",title:"Video title",caption:""}},
  code:{shape:{type:"code",caption:"What this does",language:"bash",text:"exact command or code"}},
  stats:{shape:{type:"stats",title:"Numbers",items:[{label:"Label",value:"128",note:"Context"}]}},
  timeline:{shape:{type:"timeline",title:"Timeline",items:[{label:"01",title:"Event",text:"What happened"}]}},
  cta:{shape:{type:"cta",title:"Read next",links:[{label:"Button label",href:"/guides",variant:"primary"}]}},
  resources:{shape:{type:"resources",title:"Apps and websites",layout:"rows",items:[{name:"App or website name",description:"Optional short description",href:"https://example.com/download",label:"Download"}]}},
  checklist:{shape:{type:"checklist",title:"Key points",items:["Point"]}},
  faq:{shape:{type:"faq",title:"Questions",items:[{question:"Question?",answer:"Answer"}]}},
  facts:{shape:{type:"facts",title:"Quick facts",items:[{label:"Event",value:"BMIC 2026"}]}},
  countdown:{shape:{type:"countdown",title:"Event countdown",target:"YYYY-MM-DDTHH:mm",note:"Doors open early",endedText:"The event has started."}},
  poll:{shape:{type:"poll",title:"Reader poll",question:"Question?",options:["Option one","Option two"],expiresEnabled:false,expiresAt:"YYYY-MM-DDTHH:mm"}},
};

const imageGuide={
  marker:"[IMAGE: short shot description | type: photo | orientation: landscape | alt: useful alt text]",
  when:"Use only when the section needs a real image to make the point. Put the marker as its own text block exactly where the image should go.",
  types:["hero","photo","screenshot","infographic","diagram"],
  orientation:["landscape 16:9","portrait 4:5","square 1:1"],
  rules:[
    "Describe the exact shot the editor should add, not a generic request.",
    "Name the subject, framing, orientation and the useful alt text.",
    "Keep the marker on one line inside a text block. Do not use Markdown image syntax, image URLs or image blocks.",
    "Do not put a marker in a section that works without an image.",
    "The operator replaces the marker with the real image and caption in the editor.",
  ],
  examples:[
    "[IMAGE: Vertical infographic comparing the three launch maps by size and style | type: infographic | orientation: portrait | alt: Comparison of Mumbai, Transit 213 and the third map]",
    "[IMAGE: In-game screenshot of the new weapon attachment screen | type: screenshot | orientation: landscape | alt: Attachment screen showing the new barrel options]",
  ],
};

export function articleImportTemplate(kind:ArticleKind,topics:EditorTopic[],minimumWords=articleImportMinimumWords){
  const target=Math.max(articleImportMinimumWords,Math.min(articleImportMaximumWords,Math.round(minimumWords)));
  return {
    schema:articleImportVersion,
    _minimumWords:target,
    _reference:{
      url:articleImportReferenceUrl,
      words:articleImportReferenceWords,
      note:"The reference article is the minimum quality and length bar. The brief may ask for a longer article; follow the longer target.",
    },
    _blockGuide:blockGuide,
    _imageGuide:imageGuide,
    _instructions:[
      "Return the completed JSON in both forms: a JSON file the operator can download, and the complete raw JSON in a copyable code block for pasting. Both copies must be identical and complete. Do not add commentary outside those two deliverables, and do not abbreviate the JSON.",
      "Before writing, read and apply the attached humanizer skill (remove AI-sounding prose) and the attached seo-audit skill (search intent, title, summary, headings, internal links candidates and on-page SEO). Do not copy those skill files into the article.",
      `Minimum length: the imported body copy must contain at least ${target.toLocaleString("en-IN")} words, excluding code blocks. The live reference is ${articleImportReferenceUrl} (${articleImportReferenceWords.toLocaleString("en-IN")} words). If the operator asks for a longer article, follow the longer number. Count the words before returning. Never return a short article.`,
      "Use only verified information supplied by the user or supported by real sources. Do not invent facts, quotes, tests, authors, dates, video ids or source URLs. Ask for missing facts rather than guessing.",
      "Use sections with title, blocks and children (empty array when there are none). Use blocks instead of the legacy text/codeBlocks fields. Choose the block that suits each part of the article: text for paragraphs and lists, quote for real quotes, callout for a useful aside, table for comparisons, stats for verified figures, timeline for a sequence, checklist for takeaways, FAQ for reader questions, facts for event details, poll only when a real reader poll is wanted, video only with a real user-supplied YouTube id, countdown only with a real event date. Do not use image files, galleries, compare, hotspots, teams, related or source blocks: those are added manually in the editor. Use resources blocks for useful verified app or website download, purchase or visit links; include name, optional description, href and label, with rows or grid layout. Never invent destinations or logo URLs. Logos are selected manually. Use only the text image marker described below when a section needs a picture.",
      "Where a section needs an image, insert one standalone text block with an image marker at the exact position: [IMAGE: short shot description | type: photo | orientation: landscape | alt: useful alt text]. Use _imageGuide for the allowed types and examples. Do not add image URLs or image fields. The operator replaces this marker with the real image.",
      "Each block shape is listed in _blockGuide. Do not add fields that are not in the shape. Use empty strings for optional text and empty arrays for missing optional lists. Do not add ids; the importer creates them. Poll blocks may set expiresEnabled and a real expiresAt in IST; after that time readers see final results only.",
      "Markdown is allowed inside text blocks: paragraphs, bold, links, lists and tables. Use single backticks for exact commands, paths, versions, dates and setting labels. No HTML, image URLs or Markdown images. Use the image marker described below when a section needs an image.",
      "Use at least six substantive sections for news and guides, or five for opinion pieces, with descriptive sentence-case headings. Aim for a complete editorial article rather than a summary.",
      "sources contains title, url and publisher objects. Use only real complete http or https URLs supplied by the user or verified during research. Do not use placeholder sources; use an empty array only when no source exists.",
      "Cite factual claims in the article with inline markers like [^1], [^2] and so on. Every number must match the matching item position in sources. Add at least one inline citation when sources are present. Do not leave facts uncited or cite a source that is not in the list.",
      "Leave publishedAt and coverageDate empty for the operator unless the user supplied them. publishedAt uses YYYY-MM-DDTHH:mm in India Standard Time; coverageDate uses YYYY-MM-DD. showPublishedTime is false unless requested.",
      "Author, profile details, all images, captions and credits, framing, related articles and custom accent are selected manually in the editor. Do not add those fields.",
      "This file is imported as article data only. The operator reviews it before opening the editor; importing does not save or publish it."
    ],
    _topics:topics.map(({kind,id,label})=>({kind,id,label})),
    article:{
      kind,
      topic:topics.find(topic=>topic.kind===kind)?.id??"",
      title:"",
      summary:"",
      publishedAt:"",
      showPublishedTime:false,
      coverageDate:"",
      coverageFollowsPublish:true,
      sections:[{title:"",blocks:[{type:"text",text:""}],children:[]}],
      sources:[],
    },
  };
}

type ObjectRow=Record<string,unknown>;
const fail=(message:string):never=>{throw Error(message);};
const words=(value:string)=>value.replace(/[`*_>#|~-]/g," ").trim().split(/\s+/).filter(Boolean).length;
const contentWords=(value:string)=>words(value.replace(/\[IMAGE:[^\]]*\]/gi," "));
function object(value:unknown,path:string):ObjectRow{if(!value||typeof value!=="object"||Array.isArray(value))fail(`${path} must be an object.`);return value as ObjectRow;}
function keys(row:ObjectRow,allowed:string[],path:string){const unknown=Object.keys(row).filter(key=>!allowed.includes(key));if(unknown.length)fail(`${path}: unsupported field "${unknown[0]}". Author and images are selected manually.`);}
function string(value:unknown,path:string,max:number,required=false,preserve=false){if(typeof value!=="string"||value.length>max)fail(`${path} must be text with at most ${max.toLocaleString("en-IN")} characters.`);const result=(value as string).trim();if(required&&!result)fail(`Fill ${path}.`);return preserve?value as string:result;}
function list(value:unknown,path:string,max:number,min=0):unknown[]{if(!Array.isArray(value)||value.length>max||value.length<min)fail(`${path} must be an array with between ${min} and ${max} items.`);return value as unknown[];}
function flag(value:unknown,path:string,fallback:boolean){if(value===undefined)return fallback;if(typeof value!=="boolean")fail(`${path} must be true or false.`);return value as boolean;}
function validDate(value:string){return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+"+05:30"))&&new Date(Date.parse(value+"+05:30")+330*60000).toISOString().slice(0,16)===value;}
function href(value:unknown,path:string,required=false):string{
  const text=string(value??"",path,3000,required);
  if(!text)return "";
  try{const url=new URL(text,"https://infirals.local");if(!["http:","https:"].includes(url.protocol)||url.username||url.password)throw Error();return text;}catch{fail(`${path} must be a complete http or https URL.`);}
  return "";
}
function dateValue(value:unknown,path:string){
  const text=string(value,path,30,true);
  if(!validDate(text))fail(`${path} must be a valid YYYY-MM-DDTHH:mm date in IST.`);
  return text;
}
function parseBlocks(value:unknown,path:string):EditorBlock[]{
  const rows=list(value,path,blockLimits.blocksPerSection,1);
  return rows.map((raw,index)=>{
    const location=`${path}[${index}]`,block=object(raw,location),type=string(block.type,`${location}.type`,30,true);
    switch(type){
      case "text":{
        keys(block,["type","text"],location);
        return {id:crypto.randomUUID(),type:"text",text:string(block.text,`${location}.text`,blockLimits.textLength,true,true)};
      }
      case "quote":{
        keys(block,["type","text","attribution","role","sourceUrl"],location);
        return {id:crypto.randomUUID(),type:"quote",text:string(block.text,`${location}.text`,blockLimits.quoteText,true),attribution:string(block.attribution??"",`${location}.attribution`,blockLimits.quoteAttribution),role:string(block.role??"",`${location}.role`,blockLimits.quoteAttribution),sourceUrl:href(block.sourceUrl??"",`${location}.sourceUrl`)};
      }
      case "callout":{
        keys(block,["type","tone","title","text"],location);
        const tone=string(block.tone,`${location}.tone`,20,true);
        if(!(calloutTones as readonly string[]).includes(tone))fail(`${location}.tone must be info, tip, warning, prediction or note.`);
        const title=string(block.title??"",`${location}.title`,blockLimits.calloutTitle),text=string(block.text??"",`${location}.text`,blockLimits.calloutText);
        if(!title&&!text)fail(`Add a title or text to ${location}.`);
        return {id:crypto.randomUUID(),type:"callout",tone:tone as CalloutTone,title,text};
      }
      case "table":{
        keys(block,["type","caption","columns","rows","highlightRows"],location);
        const columns=list(block.columns,`${location}.columns`,blockLimits.tableColumns,1).map((cell,column)=>string(cell,`${location}.columns[${column}]`,blockLimits.tableCell,true));
        const rows=list(block.rows,`${location}.rows`,blockLimits.tableRows,1).map((row,rowIndex)=>list(row,`${location}.rows[${rowIndex}]`,columns.length,columns.length).map((cell,column)=>string(cell,`${location}.rows[${rowIndex}][${column}]`,blockLimits.tableCell)));
        const highlightRows=list(block.highlightRows??[],`${location}.highlightRows`,rows.length).map((value,position)=>{const number=Number(value);if(!Number.isInteger(number)||number<0||number>=rows.length)fail(`${location}.highlightRows[${position}] must be a row index.`);return number;});
        return {id:crypto.randomUUID(),type:"table",caption:string(block.caption??"",`${location}.caption`,blockLimits.tableCaption),columns,rows,highlightRows};
      }
      case "video":{
        keys(block,["type","provider","videoId","url","title","caption"],location);
        const provider=block.provider===undefined?"youtube":string(block.provider,`${location}.provider`,20);
        if(provider!=="youtube")fail(`${location}.provider must be youtube.`);
        const videoId=block.videoId!==undefined?string(block.videoId,`${location}.videoId`,20):(()=>{const url=string(block.url,`${location}.url`,3000);const match=/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(url);return match?.[1]??"";})();
        if(!/^[A-Za-z0-9_-]{11}$/.test(videoId))fail(`${location} needs a real 11-character YouTube video id.`);
        return {id:crypto.randomUUID(),type:"video",provider:"youtube",videoId,title:string(block.title,`${location}.title`,300,true),caption:string(block.caption??"",`${location}.caption`,1000)};
      }
      case "code":{
        keys(block,["type","caption","language","text"],location);
        const language=string(block.language??"text",`${location}.language`,100)||"text";
        return {id:crypto.randomUUID(),type:"code",caption:string(block.caption??"",`${location}.caption`,blockLimits.imageCaption),language:(codeLanguages as readonly string[]).includes(language)?language as typeof codeLanguages[number]:"text",text:string(block.text,`${location}.text`,200000,true,true)};
      }
      case "stats":{
        keys(block,["type","title","items"],location);
        const items=list(block.items,`${location}.items`,blockLimits.statsItems,1).map((item,itemIndex)=>{const row=object(item,`${location}.items[${itemIndex}]`);keys(row,["label","value","note"],`${location}.items[${itemIndex}]`);return {label:string(row.label,`${location}.items[${itemIndex}].label`,120,true),value:string(row.value,`${location}.items[${itemIndex}].value`,120,true),note:string(row.note??"",`${location}.items[${itemIndex}].note`,300)};});
        return {id:crypto.randomUUID(),type:"stats",title:string(block.title??"",`${location}.title`,200),items};
      }
      case "timeline":{
        keys(block,["type","title","items"],location);
        const items=list(block.items,`${location}.items`,blockLimits.timelineItems,1).map((item,itemIndex)=>{const row=object(item,`${location}.items[${itemIndex}]`);keys(row,["label","title","text"],`${location}.items[${itemIndex}]`);return {label:string(row.label??"",`${location}.items[${itemIndex}].label`,40),title:string(row.title,`${location}.items[${itemIndex}].title`,200,true),text:string(row.text,`${location}.items[${itemIndex}].text`,1000,true)};});
        return {id:crypto.randomUUID(),type:"timeline",title:string(block.title??"",`${location}.title`,200),items};
      }
      case "resources":{
        keys(block,["type","title","layout","items"],location);
        const layout=string(block.layout??"rows",`${location}.layout`,10);
        if(layout!=="rows"&&layout!=="grid")fail(`${location}.layout must be rows or grid.`);
        const items=list(block.items,`${location}.items`,blockLimits.resourceItems,1).map((item,index)=>{
          const path=`${location}.items[${index}]`,row=object(item,path);
          keys(row,["name","description","href","label"],path);
          const url=href(row.href,`${path}.href`,true);
          if(!/^https?:\/\//i.test(url)&&!/^\/(?!\/)/.test(url))fail(`${path}.href must be an http(s) URL or internal path.`);
          return {id:crypto.randomUUID(),name:string(row.name,`${path}.name`,200,true),description:string(row.description??"",`${path}.description`,blockLimits.resourceDescription),href:url,label:string(row.label??"Visit website",`${path}.label`,blockLimits.resourceLabel,true),logo:null};
        });
        return {id:crypto.randomUUID(),type:"resources",title:string(block.title??"",`${location}.title`,200),layout:layout as "rows"|"grid",items};
      }
      case "cta":{
        keys(block,["type","title","links"],location);
        const links=list(block.links,`${location}.links`,blockLimits.ctaLinks,1).map((link,linkIndex)=>{const row=object(link,`${location}.links[${linkIndex}]`);keys(row,["label","href","variant"],`${location}.links[${linkIndex}]`);const variant=string(row.variant??"primary",`${location}.links[${linkIndex}].variant`,20);if(!["primary","secondary"].includes(variant))fail(`${location}.links[${linkIndex}].variant must be primary or secondary.`);return {label:string(row.label,`${location}.links[${linkIndex}].label`,120,true),href:href(row.href,`${location}.links[${linkIndex}].href`,true),variant:variant as "primary"|"secondary"};});
        return {id:crypto.randomUUID(),type:"cta",title:string(block.title,`${location}.title`,200,true),links};
      }
      case "checklist":{
        keys(block,["type","title","items"],location);
        const items=list(block.items,`${location}.items`,blockLimits.checklistItems,1).map((item,itemIndex)=>string(item,`${location}.items[${itemIndex}]`,blockLimits.checklistItem,true));
        return {id:crypto.randomUUID(),type:"checklist",title:string(block.title??"",`${location}.title`,200),items};
      }
      case "faq":{
        keys(block,["type","title","items"],location);
        const items=list(block.items,`${location}.items`,blockLimits.faqItems,1).map((item,itemIndex)=>{const row=object(item,`${location}.items[${itemIndex}]`);keys(row,["question","answer"],`${location}.items[${itemIndex}]`);return {question:string(row.question,`${location}.items[${itemIndex}].question`,blockLimits.faqQuestion,true),answer:string(row.answer,`${location}.items[${itemIndex}].answer`,blockLimits.faqAnswer,true)};});
        return {id:crypto.randomUUID(),type:"faq",title:string(block.title??"",`${location}.title`,200),items};
      }
      case "facts":{
        keys(block,["type","title","items"],location);
        const items=list(block.items,`${location}.items`,blockLimits.factsItems,1).map((item,itemIndex)=>{const row=object(item,`${location}.items[${itemIndex}]`);keys(row,["label","value"],`${location}.items[${itemIndex}]`);return {label:string(row.label,`${location}.items[${itemIndex}].label`,blockLimits.factLabel,true),value:string(row.value,`${location}.items[${itemIndex}].value`,blockLimits.factValue,true)};});
        return {id:crypto.randomUUID(),type:"facts",title:string(block.title??"",`${location}.title`,blockLimits.countdownTitle),items};
      }
      case "countdown":{
        keys(block,["type","title","target","note","endedText"],location);
        return {id:crypto.randomUUID(),type:"countdown",title:string(block.title??"",`${location}.title`,blockLimits.countdownTitle),target:dateValue(block.target,`${location}.target`),note:string(block.note??"",`${location}.note`,blockLimits.countdownNote),endedText:string(block.endedText??"",`${location}.endedText`,blockLimits.countdownEnded)};
      }
      case "poll":{
        keys(block,["type","title","question","options","expiresEnabled","expiresAt"],location);
        const options=list(block.options,`${location}.options`,blockLimits.pollOptions,2).map((option,optionIndex)=>string(option,`${location}.options[${optionIndex}]`,blockLimits.pollOption,true)).map(label=>({id:crypto.randomUUID(),label}));
        const expiresEnabled=flag(block.expiresEnabled,`${location}.expiresEnabled`,false);
        const expiresAt=block.expiresAt===undefined?"":string(block.expiresAt,`${location}.expiresAt`,30);
        if(expiresEnabled&&(!expiresAt||!validDate(expiresAt)))fail(`${location}.expiresAt must be a valid YYYY-MM-DDTHH:mm date in IST when expiry is enabled.`);
        return {id:crypto.randomUUID(),type:"poll",title:string(block.title??"",`${location}.title`,blockLimits.pollTitle),question:string(block.question,`${location}.question`,blockLimits.pollQuestion,true),options,expiresEnabled,expiresAt};
      }
      default:return fail(`${location}.type "${type}" is not supported by the importer. Use text, quote, callout, table, video, code, stats, timeline, cta, resources, checklist, faq, facts, countdown or poll. Images, galleries, hotspots, comparisons, teams, related and source blocks are added manually.`);
    }
  });
}
function countBlocks(blocks:EditorBlock[]|undefined):number{
  if(!blocks)return 0;
  let total=0;
  for(const block of blocks){
    switch(block.type){
      case "text":total+=contentWords(block.text);break;
      case "quote":total+=words(`${block.text} ${block.attribution}`);break;
      case "callout":total+=words(`${block.title} ${block.text}`);break;
      case "table":total+=words([block.caption,...block.columns,...block.rows.flat()].join(" "));break;
      case "stats":total+=words(`${block.title} ${block.items.map(item=>`${item.label} ${item.value} ${item.note}`).join(" ")}`);break;
      case "timeline":total+=words(block.items.map(item=>`${item.label} ${item.title} ${item.text}`).join(" "));break;
      case "cta":total+=words(block.links.map(link=>link.label).join(" "));break;
      case "resources":total+=words([block.title,...block.items.flatMap(item=>[item.name,item.description,item.label])].join(" "));break;
      case "checklist":total+=words(block.items.join(" "));break;
      case "faq":total+=words(block.items.map(item=>`${item.question} ${item.answer}`).join(" "));break;
      case "facts":total+=words(block.items.map(item=>`${item.label} ${item.value}`).join(" "));break;
      case "countdown":total+=words(`${block.title} ${block.note} ${block.endedText}`);break;
      case "poll":total+=words(`${block.question} ${block.options.map(option=>option.label).join(" ")}`);break;
      default:break;
    }
  }
  return total;
}
export function articleWordCount(article:EditorArticle):number{
  const walk=(rows:EditorSection[]):number=>rows.reduce((total,row)=>total+countBlocks(row.blocks)+(row.blocks?0:contentWords(row.text))+walk(row.children),0);
  return walk(article.sections);
}

/** Inline citation numbers such as [^1] used by the public article renderer. */
export function articleCitationNumbers(article:EditorArticle):number[]{
  return Array.from(JSON.stringify(article.sections).matchAll(/\[\^(\d{1,3})\]/g),match=>Number(match[1]));
}

/** Image markers are plain text so the operator can replace them with real images. */
export function articleImagePlaceholders(article:EditorArticle):string[]{
  const found:string[]=[];
  const remember=(text:string)=>{for(const match of text.matchAll(/\[IMAGE:[^\]]*\]/gi))found.push(match[0]);};
  const walk=(rows:EditorSection[])=>{for(const row of rows){
    if(!row.blocks)remember(row.text);
    for(const block of row.blocks??[]){
      if(block.type==="text")remember(block.text);
      else if(block.type==="quote")remember(block.text);
      else if(block.type==="callout")remember(`${block.title} ${block.text}`);
      else if(block.type==="faq")remember(block.items.map(item=>item.answer).join(" "));
    }
    walk(row.children);
  }};
  walk(article.sections);
  return found;
}

/** Accept a pasted AI reply that includes a fenced JSON block or short surrounding prose. */
export function articleImportInput(input:string){
  const raw=input.trim().replace(/^\uFEFF/,"");
  const fenced=/```(?:json)?\s*\r?\n([\s\S]*?)\r?\n?```/i.exec(raw);
  if(fenced)return fenced[1].trim();
  if(/^[{[]/.test(raw))return raw;
  const first=raw.indexOf("{"),last=raw.lastIndexOf("}");
  return first>=0&&last>first?raw.slice(first,last+1):raw;
}

/** Parses data only. Every imported draft gets fresh ids and empty manual fields. */
export function parseArticleImport(input:string,topics:EditorTopic[]):EditorArticle{
  if(new TextEncoder().encode(input).length>articleImportLimit)fail("Use a JSON file smaller than 3 MB.");
  const text=articleImportInput(input);
  let parsed:unknown;try{parsed=JSON.parse(text);}catch{fail("This is not valid JSON. Upload the filled template or paste only its JSON.");}
  const root=object(parsed,"File"),wrapped=Object.hasOwn(root,"article");
  if(root.schema!==undefined&&root.schema!==articleImportVersion&&root.schema!==articleImportLegacyVersion)fail(`Use the ${articleImportVersion} template. This file declares an unsupported schema.`);
  if(wrapped)keys(root,["schema","_instructions","_topics","_reference","_blockGuide","_imageGuide","_minimumWords","article"],"File");
  let minimumWords=articleImportMinimumWords;
  if(wrapped&&root._minimumWords!==undefined){
    const value=root._minimumWords;
    if(typeof value!=="number"||!Number.isInteger(value)||value<articleImportMinimumWords||value>articleImportMaximumWords)fail(`_minimumWords must be a whole number between ${articleImportMinimumWords} and ${articleImportMaximumWords}.`);
    minimumWords=value as number;
  }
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
      const location=`${path}[${index}]`,section=object(value,location);keys(section,["title","text","codeBlocks","children","blocks"],location);
      const title=string(section.title,`${location}.title`,500,true);
      let text="",codeBlocks:EditorSection["codeBlocks"]=[],blocks:EditorBlock[]|undefined;
      if(section.blocks!==undefined){
        if(section.text!==undefined||section.codeBlocks!==undefined)fail(`Use either blocks or text/codeBlocks in ${location}, not both.`);
        blocks=parseBlocks(section.blocks,`${location}.blocks`);
        if(!blocks.length)fail(`Add at least one block to ${location}.`);
      }else{
        text=string(section.text??"",`${location}.text`,200000,false,true);
        if(/!\[[^\]]*\]\(/.test(text))fail(`${location}.text contains an image. Add images manually in the editor.`);
        codeBlocks=list(section.codeBlocks??[],`${location}.codeBlocks`,20).map((value,index)=>{
          const path=`${location}.codeBlocks[${index}]`,block=object(value,path);keys(block,["caption","language","text"],path);
          return {id:crypto.randomUUID(),caption:string(block.caption??"",`${path}.caption`,3000),language:string(block.language??"text",`${path}.language`,100),text:string(block.text,`${path}.text`,200000,true,true)};
        });
      }
      const children=section.children===undefined?[]:sections(section.children,`${location}.children`,depth+1);
      if(!blocks&&!text&&!codeBlocks.length&&!children.length)fail(`Add text or code to ${location}.`);
      return {id:crypto.randomUUID(),title,text,codeBlocks,children,image:null,placement:"above",...(blocks?{blocks}:{})};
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
  const article={...base,title:string(row.title,"article.title",500,true),summary:string(row.summary,"article.summary",5000,true),topic:topicId,accent:topic!.accent,publishedAt,showPublishedTime:flag(row.showPublishedTime,"article.showPublishedTime",false),coverageDate:kind==="news"?(follows?publishedAt.slice(0,10):(coverageDate||publishedAt.slice(0,10))):"",coverageFollowsPublish:follows,sections:rows,sources};
  const wordCount=articleWordCount(article);
  if(wordCount<minimumWords)fail(`This article is ${wordCount.toLocaleString("en-IN")} words. Imported articles need at least ${minimumWords.toLocaleString("en-IN")} words of body copy. Add more reporting and detail, then import again.`);
  const citations=articleCitationNumbers(article);
  if(sources.length){
    if(!citations.length)fail("This import has sources but no inline citations. Add markers like [^1] in the article text for each cited claim, matching the numbered sources list.");
    const invalid=citations.find(number=>number<1||number>sources.length);
    if(invalid!==undefined)fail(`Citation [^${invalid}] has no matching source. Keep citation numbers between 1 and ${sources.length}.`);
  }
  return article;
}





