/* eslint-disable @next/next/no-img-element -- The public preview banner must render data URLs and /article-media uploads without next/image optimisation. */
import {articlePublicId, framingStyle, type EditorArticle, type EditorImage, type EditorSection} from "@/lib/admin/article-editor-model";
import {ArticleActions} from "@/components/content/article-actions";
import bannerStyle from "@/components/content/article-banner.module.css";
import {ArticleSectionContent, type ArticleBlockContext, type RelatedCard} from "@/components/content/article-blocks";
import {articleSectionContents, articleSectionHeadingId} from "@/components/content/article-headings";
import type {PublicAuthorProfile} from "@/lib/content/author-profile";
import {Fragment,type ReactNode,type CSSProperties} from "react";
import {ThumbsUpIcon,ThumbsDownIcon,EyeIcon} from "@phosphor-icons/react/dist/ssr";
import {ContentArticle} from "@/components/content/pages";
import {BlogArticle} from "@/components/blog/blog-pages";
import {publicContent} from "@/lib/content/registry";
import {editorReadingMinutes} from "@/lib/content/reading-time";
import {editorialUpdateDate} from "@/lib/content/format";
import {articleRenderOptions} from "@/lib/content/routes";
import {blogPosts,type BlogPost} from "@/content/blog";
import {articleRoomRecords} from "@/lib/admin/article-room";
import {contentTopics,type PublicArticle,type Block} from "@/lib/content/types";
import {ImageCredit} from "@/components/content/image-credit";
import {RelatedArticleRail} from "@/components/content/related-article-rail";
import {ArticleShare} from "@/components/content/article-share";
import type {ContentSlots} from "@/components/content/blocks";
import guide from "@/components/dev/content-c1/guide-article.module.css";
import feedback from "@/components/content/article-feedback.module.css";
import actions from "@/components/content/article-actions.module.css";
import content from "@/components/content/content.module.css";

type RailCards = Parameters<typeof RelatedArticleRail>[0]["cards"];

function FeedbackPreview(){return <div className={actions.actions} data-share="true"><section className={feedback.feedback}><h2>Was this article helpful?</h2><div className={feedback.controls}><button disabled>Yes<span><ThumbsUpIcon size={18} aria-hidden="true"/></span></button><button disabled>No<span><ThumbsDownIcon size={18} aria-hidden="true"/></span></button></div></section><ArticleShare articleId="preview" title="Article preview" url="" preview/></div>;}
/** Public banner: the same 192/47 crop frame the editor shows, with no admin CSS or JS. */
function PreviewBanner({image}:{image:EditorImage}){
  return <div className={`${guide.hero} ${content.articleCover} ${content.guideCover} ${content.previewBanner} ${bannerStyle.banner}`}>
    <div className={content.previewBannerImage}>
      <img src={image.src} alt={image.alt} width={image.width&&image.width>0?image.width:undefined} height={image.height&&image.height>0?image.height:undefined} loading="eager" decoding="async" fetchPriority="high" style={framingStyle(image,"banner")}/>
    </div>
    <ImageCredit caption={image.caption} credit={image.credit} placement="cover"/>
  </div>;
}
/** Related cards arrive resolved from the server pages; the in-body blocks need the same pool. */
function relatedPool(cards:RailCards|undefined):RelatedCard[]{
  return (cards??[]).map(card=>({id:card.id,path:card.path,title:card.title,summary:card.summary,topic:card.topic?String(card.topic):undefined,kind:card.kind?String(card.kind):undefined,label:card.label??undefined,accent:typeof card.accent==="string"?card.accent:undefined,hero:card.hero?{src:card.hero.src,alt:card.hero.alt,caption:card.hero.caption,credit:card.hero.credit,width:card.hero.width,height:card.hero.height}:null}));
}
function BlogSections({rows,context,level=2}:{rows:EditorSection[];context:ArticleBlockContext;level?:2|3}){
  const Heading=level===2?"h2":"h3";
  return <>{rows.map(row=>{
    const headingId=articleSectionHeadingId(row.title||"Untitled section",row.id);
    return <Fragment key={row.id}>
      <Heading id={headingId}>{row.title||"Untitled section"}</Heading>
      <ArticleSectionContent section={row} context={context}/>
      <BlogSections rows={row.children} context={context} level={3}/>
    </Fragment>;
  })}</>;
}

export function PublicArticlePreview({draft,dates,authorProfiles=[],topicLabel,publishedPath,relatedCards,relatedBlocks,native,publicBreadcrumbs}:{draft:EditorArticle;dates?:{publishedAt:string;updatedAt:string|null};authorProfiles?:PublicAuthorProfile[];topicLabel?:string;publishedPath?:string;relatedCards?:RailCards;relatedBlocks?:RailCards;native?:import("@/lib/admin/article-workspace").PublishedArticle["native"];publicBreadcrumbs?:{label:string;href:string}[]}){
  const records=articleRoomRecords(),catalogSource=records.find(row=>row.id===draft.id),source=native?{editor:native.editor,path:publishedPath??catalogSource?.path}:catalogSource,base=native?.content??(source?.path?publicContent.find(source.path):undefined);
  const bannerUnchanged=JSON.stringify(source?.editor?.banner)===JSON.stringify(draft.banner);
  const banner=draft.banner?<PreviewBanner image={draft.banner}/>:<div/>;
  const date=dates?.publishedAt??new Date(`${draft.publishedAt}+05:30`).toISOString();
  const style={"--preview-accent":draft.accent,"--article-color":draft.accent} as CSSProperties;
  const actionsSlot=publishedPath?<ArticleActions articleId={articlePublicId(draft.id)} title={draft.title} path={publishedPath}/>:<FeedbackPreview/>;
  // Both the preview page and the published page now pass workspace-resolved cards.
  // No fallback resolves ids from the admin registry, so the public bridge stays admin-free.
  const relatedSlot=relatedCards?<RelatedArticleRail cards={relatedCards} className={guide.next}/>:undefined;
  // Draft sections always render through the shared block renderer. Native body
  // slots are no longer reused for workspace drafts (owner-approved migration);
  // static registry pages keep their existing ContentArticle pipeline.
  const relatedPoolCards:[RelatedCard[],RelatedCard[]]=[relatedPool(relatedCards),relatedPool(relatedBlocks)];
  const contextRelated=Array.from(new Map([...relatedPoolCards[0],...relatedPoolCards[1]].map(card=>[card.id,card])).values());
  const blockContext:ArticleBlockContext={sources:draft.sources,related:contextRelated,kind:draft.kind};
  const readingMinutes=editorReadingMinutes(draft);
  const updatedIso=dates?dates.updatedAt:editorialUpdateDate(draft.updatedAt);
  let page:ReactNode;
  if(draft.kind==="blog"){
    const original=native?.blog??blogPosts.find(post=>`blog:${post.slug}`===draft.id);
    const post:BlogPost={authorProfiles,slug:publishedPath?.split("/").at(-1)??original?.slug??"preview",title:draft.title||"Untitled article",excerpt:draft.summary,topic:(topicLabel??(draft.topic[0]?.toUpperCase()+draft.topic.slice(1))) as BlogPost["topic"],format:original?.format??"Opinion",layout:original?.layout??"editorial",image:draft.banner?.src??"",imageAlt:draft.banner?.alt??"",author:draft.author||"Unassigned",published:date,sections:draft.sections.map(row=>({id:row.id,title:row.title,paragraphs:[{text:row.text}]})),sources:draft.sources.map(row=>({title:row.title,url:/^https?:\/\//.test(row.url)?row.url:"#"}))};
    page=<BlogArticle post={post} showPublishedTime={draft.showPublishedTime??false} heroSlot={bannerUnchanged?undefined:banner} sectionsSlot={<BlogSections rows={draft.sections} context={blockContext}/>} contentsEntries={articleSectionContents(draft.sections)} relatedSlot={relatedSlot} actionSlot={actionsSlot} readingMinutes={readingMinutes} updatedAt={updatedIso}/>;
  }else{
    const topic=contentTopics.includes(draft.topic as never)?draft.topic as PublicArticle["topic"]:"minecraft";
    const body:Block[]=[],replace:Record<number,ReactNode>={};
    function add(rows:EditorSection[],level:2|3=2){for(const row of rows){
      const title=row.title||"Untitled section";
      body.push({type:"heading",id:articleSectionHeadingId(title,row.id),title,level});
      const index=body.length;
      body.push({type:"paragraph",text:[]});
      replace[index]=<ArticleSectionContent section={row} context={blockContext}/>;
      add(row.children,3);
    }}
    add(draft.sections);
    const article:PublicArticle={authorProfiles,id:draft.id,kind:draft.kind,showPublishedTime:draft.showPublishedTime??false,format:base?.format??(draft.kind==="guide"?"how-to":"story"),topic,path:publishedPath??base?.path??`/${draft.kind==="guide"?"guides":"news"}/${topic}/preview`,title:draft.title||"Untitled article",summary:draft.summary,publishedAt:date,updatedAt:updatedIso,hero:base?.hero??null,body,coverageDate:draft.coverageDate||undefined,contributors:[{name:draft.author||"Unassigned",role:"Author",profile:null}],sources:draft.sources.map(row=>({id:row.id,title:row.title,url:/^https?:\/\//.test(row.url)?row.url:"#",publisher:row.publisher,publishedAt:null,accessedAt:date})),media:base?.media??[],evidence:base?.evidence??{status:"preview",disclosure:"",testedVersions:[],lastVerifiedAt:null},corrections:base?.corrections??[],related:base?.related??[],community:base?.community??null,guide:base?.guide??null,news:base?.news??null};
    const originalOptions=base?articleRenderOptions(base):undefined;
    const bodySlots:ContentSlots={replace};
    page=<ContentArticle article={article} presentation={base?originalOptions?.presentation:"guide"} hideResultSummary={originalOptions?.hideResultSummary} heroCreditMode="info" bodySlots={bodySlots} imageCreditMode="info" topicLabel={topicLabel??(draft.topic==="valorant"?"VALORANT":draft.topic?draft.topic[0].toUpperCase()+draft.topic.slice(1):"No topic")} heroSlot={bannerUnchanged?undefined:banner} relatedSlot={relatedSlot} actionSlot={actionsSlot} readingMinutes={readingMinutes} updatedAt={updatedIso} breadcrumbs={publicBreadcrumbs??(base?publicContent.breadcrumbs(article):[{label:draft.kind==="guide"?"Guides":"News",href:draft.kind==="guide"?"/guides":"/news"},{label:draft.title||"Untitled article",href:"#"}])}/>;
  }
  return <div className={content.previewPage} style={style}>{page}{!publishedPath&&<div className={content.previewNotice} role="status"><EyeIcon size={20} aria-hidden="true"/><span><strong>This is a preview</strong><span>Your changes have not been published.</span></span></div>}</div>;
}
