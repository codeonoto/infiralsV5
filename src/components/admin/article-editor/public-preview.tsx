import {articlePublicId} from "@/lib/admin/article-editor-model";
import {ArticleActions} from "@/components/content/article-actions";
import bannerStyle from "@/components/content/article-banner.module.css";
import type {PublicAuthorProfile} from "@/lib/content/author-profile";
import type {ReactNode,CSSProperties} from "react";
import {ThumbsUpIcon,ThumbsDownIcon,EyeIcon} from "@phosphor-icons/react/dist/ssr";
import {ContentArticle} from "@/components/content/pages";
import {BlogArticle} from "@/components/blog/blog-pages";
import {publicContent} from "@/lib/content/registry";
import {articleRenderOptions} from "@/lib/content/routes";
import {blogPosts,type BlogPost} from "@/content/blog";
import {articleRoomRecords} from "@/lib/admin/article-room";
import {contentTopics,type PublicArticle,type Block} from "@/lib/content/types";
import type {EditorArticle,EditorSection} from "@/lib/admin/article-editor-model";
import {SectionPreview} from "./section-preview";
import {CoverImage} from "./cover-image";
import {ImageCredit} from "@/components/content/image-credit";
import {RelatedArticleRail} from "@/components/content/related-article-rail";
import {ArticleShare} from "@/components/content/article-share";
import type {ContentSlots} from "@/components/content/blocks";
import guide from "@/components/dev/content-c1/guide-article.module.css";
import feedback from "@/components/content/article-feedback.module.css";
import actions from "@/components/content/article-actions.module.css";
import content from "@/components/content/content.module.css";
import s from "./public-preview.module.css";

function FeedbackPreview(){return <div className={actions.actions} data-share="true"><section className={feedback.feedback}><h2>Was this article helpful?</h2><div className={feedback.controls}><button disabled>Yes<span><ThumbsUpIcon size={18} aria-hidden="true"/></span></button><button disabled>No<span><ThumbsDownIcon size={18} aria-hidden="true"/></span></button></div></section><ArticleShare articleId="preview" title="Article preview" url="" preview/></div>;}
function RelatedPreview({draft}:{draft:EditorArticle}){
  const rows=articleRoomRecords();
  const cards=draft.relatedIds.flatMap<Parameters<typeof RelatedArticleRail>[0]["cards"][number]>(id=>{
    const row=rows.find(item=>item.id===id);if(!row)return [];
    const original=row.path?publicContent.find(row.path):undefined;
    if(original)return [original];
    const image=row.editor?.banner;
    return [{id:row.id,path:row.path??"#",title:row.title,summary:row.summary,topic:row.topic,kind:row.kind,label:row.kind==="blog"?"Blog":undefined,hero:image?{id:`related-${row.id}`,src:image.src,alt:image.alt,caption:image.caption,credit:image.credit,mobileSrc:null,width:1600,height:900}:null}];
  });
  return <RelatedArticleRail cards={cards} className={guide.next}/>;
}
function BlogSections({rows,level=2}:{rows:EditorSection[];level?:2|3}){const Heading=level===2?"h2":"h3";return rows.map(row=><section key={row.id} id={row.id}><Heading>{row.title||"Untitled section"}</Heading><SectionPreview section={row}/><BlogSections rows={row.children} level={3}/></section>);}
function sectionContents(rows:EditorSection[]):{id:string;title:string}[]{return rows.flatMap(row=>[{id:row.id,title:row.title||"Untitled section"},...sectionContents(row.children)]);}

export function PublicArticlePreview({draft,authorProfiles=[],topicLabel,publishedPath,relatedCards,native,publicBreadcrumbs}:{draft:EditorArticle;authorProfiles?:PublicAuthorProfile[];topicLabel?:string;publishedPath?:string;relatedCards?:Parameters<typeof RelatedArticleRail>[0]["cards"];native?:import("@/lib/admin/article-workspace").PublishedArticle["native"];publicBreadcrumbs?:{label:string;href:string}[]}){
  const records=articleRoomRecords(),catalogSource=records.find(row=>row.id===draft.id),source=native?{editor:native.editor,path:publishedPath??catalogSource?.path}:catalogSource,base=native?.content??(source?.path?publicContent.find(source.path):undefined);
  const sectionsUnchanged=JSON.stringify(source?.editor?.sections)===JSON.stringify(draft.sections);
  const bannerUnchanged=JSON.stringify(source?.editor?.banner)===JSON.stringify(draft.banner);
  const banner=draft.banner?<div className={`${guide.hero} ${content.articleCover} ${content.guideCover} ${s.banner} ${bannerStyle.banner}`}><div className={s.bannerImage}><CoverImage image={draft.banner} frame="banner"/><ImageCredit caption={draft.banner.caption} credit={draft.banner.credit} placement="cover"/></div></div>:<div/>;
  const date=new Date(`${draft.publishedAt}+05:30`).toISOString();
  const style={"--preview-accent":draft.accent,"--article-color":draft.accent} as CSSProperties;
  const relatedUnchanged=JSON.stringify(source?.editor?.relatedIds)===JSON.stringify(draft.relatedIds);
  const actionsSlot=publishedPath?<ArticleActions articleId={articlePublicId(draft.id)} title={draft.title} path={publishedPath}/>:<FeedbackPreview/>;
  const relatedSlot=relatedCards?<RelatedArticleRail cards={relatedCards} className={guide.next}/>:relatedUnchanged?undefined:<RelatedPreview draft={draft}/>;
  let page:ReactNode;
  if(draft.kind==="blog"){
    const original=native?.blog??blogPosts.find(post=>`blog:${post.slug}`===draft.id);
    const post:BlogPost={authorProfiles,slug:publishedPath?.split("/").at(-1)??original?.slug??"preview",title:draft.title||"Untitled article",excerpt:draft.summary,topic:(topicLabel??(draft.topic[0]?.toUpperCase()+draft.topic.slice(1))) as BlogPost["topic"],format:original?.format??"Opinion",layout:original?.layout??"editorial",image:draft.banner?.src??"",imageAlt:draft.banner?.alt??"",author:draft.author||"Unassigned",published:date,sections:sectionsUnchanged&&original?original.sections:draft.sections.map(row=>({id:row.id,title:row.title,paragraphs:[{text:row.text}]})),sources:draft.sources.map(row=>({title:row.title,url:/^https?:\/\//.test(row.url)?row.url:"#"}))};
    page=<BlogArticle post={post} showPublishedTime={draft.showPublishedTime??false} heroSlot={bannerUnchanged?undefined:banner} sectionsSlot={sectionsUnchanged?undefined:<BlogSections rows={draft.sections}/>} contentsEntries={sectionContents(draft.sections)} relatedSlot={relatedSlot} actionSlot={actionsSlot}/>;
  }else{
    const topic=contentTopics.includes(draft.topic as never)?draft.topic as PublicArticle["topic"]:"minecraft";
    const body:Block[]=[],replace:Record<number,ReactNode>={},after:Record<number,ReactNode>={};
    const originalOptions=base?articleRenderOptions(base):undefined;
    const originalSections=new Map<string,EditorSection>();
    function remember(rows:EditorSection[]){for(const row of rows){originalSections.set(row.id,row);remember(row.children);}}
    remember(source?.editor?.sections??[]);
    const ranges=new Map<string,{start:number;end:number}>();
    if(base){let id="intro-0",start=0;for(const [index,block] of base.body.entries()){if(block.type==="heading"||block.type==="step"){if(index>start)ranges.set(id,{start,end:index});id=block.id;start=index;}}ranges.set(id,{start,end:base.body.length});}
    const ownContent=(row:EditorSection)=>JSON.stringify({...row,children:[]});
    function add(rows:EditorSection[],level:2|3=2){for(const row of rows){
      const original=originalSections.get(row.id),range=ranges.get(row.id);
      if(base&&original&&range&&ownContent(original)===ownContent(row)){
        for(let sourceIndex=range.start;sourceIndex<range.end;sourceIndex++){
          const next=body.length;body.push(base.body[sourceIndex]);
          if(originalOptions?.bodySlots?.replace&&Object.hasOwn(originalOptions.bodySlots.replace,sourceIndex))replace[next]=originalOptions.bodySlots.replace[sourceIndex];
          if(originalOptions?.bodySlots?.after&&Object.hasOwn(originalOptions.bodySlots.after,sourceIndex))after[next]=originalOptions.bodySlots.after[sourceIndex];
        }
      }else{body.push({type:"heading",id:row.id,title:row.title||"Untitled section",level});const index=body.length;body.push({type:"paragraph",text:[]});replace[index]=<SectionPreview section={row}/>;}
      add(row.children,3);
    }}
    add(draft.sections);
    const article:PublicArticle={authorProfiles,id:draft.id,kind:draft.kind,showPublishedTime:draft.showPublishedTime??false,format:base?.format??(draft.kind==="guide"?"how-to":"story"),topic,path:publishedPath??base?.path??`/${draft.kind==="guide"?"guides":"news"}/${topic}/preview`,title:draft.title||"Untitled article",summary:draft.summary,publishedAt:date,updatedAt:null,hero:base?.hero??null,body:sectionsUnchanged&&base?base.body:body,coverageDate:draft.coverageDate||undefined,contributors:[{name:draft.author||"Unassigned",role:"Author",profile:null}],sources:draft.sources.map(row=>({id:row.id,title:row.title,url:/^https?:\/\//.test(row.url)?row.url:"#",publisher:row.publisher,publishedAt:null,accessedAt:date})),media:base?.media??[],evidence:base?.evidence??{status:"preview",disclosure:"",testedVersions:[],lastVerifiedAt:null},corrections:base?.corrections??[],related:base?.related??[],community:base?.community??null,guide:base?.guide??null,news:base?.news??null};
    const options=base?articleRenderOptions(article):{presentation:"guide" as const,bodySlots:undefined};
    const bodySlots:ContentSlots=sectionsUnchanged&&base?options.bodySlots??{}:{replace,after};
    page=<ContentArticle article={article} {...options} heroCreditMode="info" bodySlots={bodySlots} imageCreditMode="info" topicLabel={topicLabel??(draft.topic==="valorant"?"VALORANT":draft.topic?draft.topic[0].toUpperCase()+draft.topic.slice(1):"No topic")} heroSlot={bannerUnchanged?undefined:banner} relatedSlot={relatedSlot} actionSlot={actionsSlot} breadcrumbs={publicBreadcrumbs??(base?publicContent.breadcrumbs(article):[{label:draft.kind==="guide"?"Guides":"News",href:draft.kind==="guide"?"/guides":"/news"},{label:draft.title||"Untitled article",href:"#"}])}/>;
  }
  return <div className={s.page} style={style}>{page}{!publishedPath&&<div className={s.previewNotice} role="status"><EyeIcon size={20} aria-hidden="true"/><span><strong>This is a preview</strong><span>Your changes have not been published.</span></span></div>}</div>;
}
