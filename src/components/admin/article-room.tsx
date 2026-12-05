"use client";

import {useState,useDeferredValue,useRef} from "react";

import {AlertDialog} from "radix-ui";

import dynamic from "next/dynamic";

import Link from "next/link";

import {ArticleIcon,ArrowUpRightIcon,ArrowRightIcon,MagnifyingGlassIcon,PencilSimpleIcon,PlusIcon,SquaresFourIcon,BookOpenIcon,NewspaperIcon,NotePencilIcon,HouseIcon,ListIcon,TagIcon,ImagesIcon,EyeIcon,ThumbsUpIcon,ThumbsDownIcon,TrendUpIcon,TrashIcon,CaretLeftIcon,CaretRightIcon} from "@phosphor-icons/react";

import type {ArticleStatistic,ArticleStatistics} from "@/lib/admin/article-statistics";

import {type ArticleKind,type EditorArticle,type EditorCatalog,type EditorAuthor,normalizeEditorArticle,newEditorArticle} from "@/lib/admin/article-editor-model";

import type {RoomArticle} from "@/lib/admin/article-room";

import {AdminBadge,AdminButton,AdminEmpty,AdminPanel,AdminMetric,AdminSurface,AdminDistribution} from "./admin-ui";

import {AdminSelect} from "./admin-controls";

import {ArticleAuthors,AuthorAvatar} from "./article-authors";
import {authorLabel} from "@/lib/admin/article-editor-model";
import {ArticleTopics} from "./article-topics";
import {ArticleMcpConnection} from "./article-mcp-connection";
import {ArticleAnalytics} from "./article-analytics";

import {useArticleWorkspace} from "./use-article-workspace";

import {CoverImage} from "./article-editor/cover-image";

import {BrandLogo} from "@/components/brand-logo";

import type {AdminOverview} from "@/lib/admin/overview";

import {adminSans,adminMono} from "./admin-fonts";

import {AdminTopbar} from "./admin-topbar";
import type {ArticleWorkspace} from "@/lib/admin/article-workspace";

import {useAdminAppearance,AdminAppearanceContext} from "./use-admin-appearance";

import a from "./admin-appearance.module.css";

import shell from "./admin-cream.module.css";

import s from "./article-room.module.css";

const ArticleEditor=dynamic(()=>import("./article-editor/article-editor").then(module=>module.ArticleEditor));

const ArticleCreate=dynamic(()=>import("./article-create").then(module=>module.ArticleCreate));

const kinds={news:"News",guide:"Guide",blog:"Blog"};

const sections=[{id:"overview",label:"Overview",icon:SquaresFourIcon},{id:"blog",label:"Blogs",icon:ArticleIcon},{id:"news",label:"News",icon:NewspaperIcon},{id:"guide",label:"Guide",icon:BookOpenIcon},{id:"creator",label:"Creator Room",icon:NotePencilIcon}] as const;

type RoomSection=typeof sections[number]["id"]|"library";

const date=(value:string|null)=>value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"}).format(new Date(value)):"No date";

const topicName=(value:string)=>value==="valorant"?"VALORANT":value?value[0].toUpperCase()+value.slice(1):"No topic";
const publishedPath=(article:RoomArticle)=>["published","correction"].includes(article.state)&&article.path?article.path:"";

function ArticleCard({article,author,onEdit,onDelete,compact=false,statistics,highest=false,topicLabel}:{author?:EditorAuthor;onDelete?:()=>void;topicLabel?:string;article:RoomArticle;onEdit:()=>void;compact?:boolean;statistics?:ArticleStatistic;highest?:boolean}){
  const published=["published","correction"].includes(article.state)&&article.path;
  return <AdminSurface className={`${s.articleCard} ${compact?s.compactCard:""}`}>
    <div className={s.cardCover}><CoverImage image={article.editor?.banner??null}/>{highest&&<span className={s.highest}><TrendUpIcon size={12} aria-hidden="true"/>Most viewed</span>}</div>
    <div className={s.cardContent}><div className={s.cardMeta}><span>{kinds[article.kind]}<i aria-hidden="true"/>{topicLabel??topicName(article.topic.toLowerCase())}</span><AdminBadge tone={article.state==="published"?"success":"neutral"} dot>{article.state}</AdminBadge>{article.pendingChanges&&<AdminBadge tone="warning">Unpublished changes</AdminBadge>}</div><h3>{article.title||"Untitled article"}</h3>{article.summary&&<p>{article.summary}</p>}<div className={s.articleStats}><span title="Page views in the available log period"><EyeIcon size={14} aria-hidden="true"/>{statistics?.views??"—"}</span><span title="Yes · helpful"><ThumbsUpIcon size={14} aria-hidden="true"/>{statistics?.yes??"—"} Yes</span><span title="No · not helpful"><ThumbsDownIcon size={14} aria-hidden="true"/>{statistics?.no??"—"} No</span></div><div className={s.cardFooter}>{author?<AuthorAvatar author={author}/>:<span className={s.authorAvatar} aria-hidden="true">{article.author.slice(0,1)}</span>}<span><strong>{author?.username?<Link href={`/u/${encodeURIComponent(author.username)}`}>{article.author}</Link>:article.author||"Unassigned"}</strong><small>{date(article.date)}</small></span><div className={s.cardActions}>{published&&<Link className={s.liveLink} href={article.path!} target="_blank" rel="noopener noreferrer" aria-label={`Open published article ${article.title||"untitled article"}`}><ArrowUpRightIcon size={13} aria-hidden="true"/>View live</Link>}<AdminButton variant="secondary" icon={PencilSimpleIcon} onClick={onEdit} aria-label={`Edit ${article.title||"untitled article"}`}>Edit</AdminButton>{onDelete&&<AdminButton variant="ghost" icon={TrashIcon} aria-label={`Delete ${article.title||"untitled article"}`} onClick={onDelete}/>}</div></div></div>
  </AdminSurface>;
}

export function ArticleRoom({articles,data,actor,initialWorkspace,relatedArticles=[],catalog={authors:[],media:[],topics:[]},statistics,initialSection="overview",showMcpConnection=false,recap}:{initialSection?:"overview"|"creator";articles:RoomArticle[];initialWorkspace:ArticleWorkspace;data:AdminOverview;catalog?:EditorCatalog;statistics?:ArticleStatistics;actor:string;relatedArticles?:RoomArticle[];showMcpConnection?:boolean;recap?:{name:string;url:string}}){

  const appearance=useAdminAppearance(true);

  const [section,setSection]=useState<RoomSection>(initialSection),[sort,setSort]=useState("latest");

  const [query,setQuery]=useState(""),[kind,setKind]=useState("all"),[status,setStatus]=useState("all"),[editing,setEditing]=useState<EditorArticle|null>(null),[view,setView]=useState<"grid"|"list">("grid");

  const [creating,setCreating]=useState<ArticleKind|null>(null);
  const [deleting,setDeleting]=useState<RoomArticle|null>(null);
  const [deleteBusy,setDeleteBusy]=useState(false);
  const createOpener=useRef<HTMLElement|null>(null);

  const [topicFilter,setTopicFilter]=useState("all");

  const [pages,setPages]=useState<Record<string,number>>({});

  const deferredQuery=useDeferredValue(query);

  const workspace=useArticleWorkspace(articles,catalog.topics,initialWorkspace);

  const {records,topics,ready:restored}=workspace;
  const restricted=data.role==='article_editor';
  const linkedAuthor=workspace.authors.find(author=>author.accountId===actor);
  const fixedAuthor=linkedAuthor?authorLabel(linkedAuthor):undefined;
  function startRecap() {
    if (!recap) return;
    setEditing({...newEditorArticle("news"), title: `${recap.name} recap`, topic: topics.find(topic=>topic.kind==="news"&&topic.id==="esports")?.id??"",
      author:fixedAuthor??"", sources:[{id:crypto.randomUUID(),title:recap.name,url:recap.url,publisher:"INFIRALS"}]});
  }

  const states=Array.from(new Set(records.map(record=>record.state))).sort();

  const topicKind:ArticleKind=["blog","news","guide"].includes(section)?section as ArticleKind:kind==="all"?"news":kind as ArticleKind;

  const scopedKind=["blog","news","guide"].includes(section)?section:kind;

  const matching=records.filter(record=>(scopedKind==="all"||record.kind===scopedKind)&&(status==="all"||record.state===status)&&(topicFilter==="all"||record.topic.toLowerCase()===topicFilter)&&`${record.title} ${record.author} ${record.topic} ${topics.find(topic=>topic.kind===record.kind&&topic.id===record.topic.toLowerCase())?.label??""}`.toLowerCase().includes(deferredQuery.trim().toLowerCase())).sort((a,b)=>sort==="latest"?(b.editor?.publishedAt??b.date??"").localeCompare(a.editor?.publishedAt??a.date??""):(statistics?.byArticle[b.id]?.[sort as keyof ArticleStatistic]??-1)-(statistics?.byArticle[a.id]?.[sort as keyof ArticleStatistic]??-1));

  const filtered=section==="creator"?matching.filter(row=>row.state==="draft"):matching;
  const publishedRows=matching.filter(row=>["published","correction"].includes(row.state)).sort((a,b)=>(b.editor?.publishedAt??b.date??"").localeCompare(a.editor?.publishedAt??a.date??""));
  function collection(rows:RoomArticle[],id:string,size:number){
    const key=JSON.stringify([section,id,query,kind,status,topicFilter,sort]),count=Math.max(1,Math.ceil(rows.length/size)),page=Math.min(pages[key]??0,count-1);
    return <><div className={s.collectionScroll}><div className={section==="creator"?s.collectionGrid:view==="grid"?s.articleGrid:s.articleList}>{rows.slice(page*size,page*size+size).map(record=><ArticleCard key={record.id} article={record} author={workspace.authors.find(author=>authorLabel(author)===record.author)} onDelete={!restricted&&!record.id.startsWith("blog:")?()=>requestDelete(record):undefined} topicLabel={topics.find(topic=>topic.kind===record.kind&&topic.id===record.topic.toLowerCase())?.label} onEdit={()=>open(record.id)} compact={section!=="creator"&&view==="list"} statistics={statistics?.byArticle[record.id]} highest={highest>0&&statistics?.byArticle[record.id]?.views===highest}/>)}</div></div>{!rows.length&&<AdminEmpty title={id==="drafts"?"No drafts":id==="published"?"No published articles":"No articles match"} icon={ImagesIcon}/>}<nav className={s.pagination} aria-label={id+" article pages"}><span role="status">{rows.length?page*size+1:0}–{Math.min(page*size+size,rows.length)} of {rows.length}</span><AdminButton variant="ghost" icon={CaretLeftIcon} aria-label={"Previous "+id+" articles"} disabled={page===0} onClick={()=>setPages(current=>({...current,[key]:page-1}))}/><AdminButton variant="ghost" icon={CaretRightIcon} aria-label={"Next "+id+" articles"} disabled={page===count-1} onClick={()=>setPages(current=>({...current,[key]:page+1}))}/></nav></>;
  }

  const categoryRows=records.filter(row=>["blog","news","guide"].includes(section)?row.kind===section:true);

  const total=(key:keyof ArticleStatistic)=>categoryRows.every(row=>statistics?.byArticle[row.id]?.[key]!==null&&statistics?.byArticle[row.id]?.[key]!==undefined)?categoryRows.reduce((sum,row)=>sum+(statistics?.byArticle[row.id]?.[key]??0),0):null;

  const highest=Math.max(0,...categoryRows.map(row=>statistics?.byArticle[row.id]?.views??0));

  const topicRows=Array.from(new Set(records.map(row=>row.topic.toLowerCase()))).map(topic=>({label:topics.find(item=>item.id===topic)?.label??topicName(topic),id:topic,value:records.filter(row=>row.topic.toLowerCase()===topic).length})).sort((a,b)=>b.value-a.value);

  const published=records.filter(row=>row.state==="published").length;

  function navigate(next:RoomSection){setSection(next);setQuery("");setStatus("all");setKind("all");setTopicFilter("all");window.scrollTo({top:0,behavior:"instant"});}

  function open(id:string){const row=records.find(row=>row.id===id);if(row?.editor){const topic=topics.find(topic=>topic.kind===row.kind&&topic.id===row.topic.toLowerCase());setEditing(normalizeEditorArticle({...row.editor,accent:row.editor.customAccent?row.editor.accent:topic?.accent??row.editor.accent}));}}

  function create(type?:ArticleKind){createOpener.current=document.activeElement as HTMLElement;setCreating(type??(section==="blog"?"blog":section==="guide"?"guide":"news"));}

  async function apply(article:EditorArticle,silent=false){await workspace.saveArticle(article,silent);}

  function requestDelete(record:RoomArticle){if(workspace.saving)return;setDeleting(record);}

  async function confirmDelete(){if(!deleting||deleteBusy)return;setDeleteBusy(true);try{await workspace.deleteArticle(deleting.id);setDeleting(null);}catch{/* workspace.error is shown in the room */}finally{setDeleteBusy(false);}}

  const brand=<><span className={`${shell.brandMark} ${a.articleBrandMark}`}><BrandLogo decorative/></span><span><strong>Infirals</strong><small>Article Room</small></span></>;

  return <AdminAppearanceContext.Provider value={appearance}><div className={`${adminSans.variable} ${adminMono.variable} ${shell.shell} ${a.appearance} ${a.articleTheme} ${a.sectioned}`} data-mode={appearance.mode} style={appearance.style}>

    <aside className={`${shell.sidebar} ${a.sectionSidebar}`} aria-label="Article Room navigation"><Link href="/admin/articles" className={shell.brand}>{brand}</Link><nav aria-label="Article Room sections">{sections.map(item=><button key={item.id} type="button" aria-current={section===item.id?"page":undefined} onClick={()=>navigate(item.id)}><item.icon size={19} aria-hidden="true"/><span>{item.label}</span></button>)}</nav><div className={shell.sidebarFoot}><Link href="/"><HouseIcon size={17} aria-hidden="true"/>Back to website<ArrowUpRightIcon size={14} aria-hidden="true"/></Link></div></aside>

    <AdminTopbar data={data} brand={brand} article mode={appearance.mode} theme={appearance.style} section={section} sections={[...sections]} onSectionChange={id=>navigate(id as RoomSection)} onModeChange={appearance.changeMode}><div className={`${shell.search} ${a.articleSearch}`}><MagnifyingGlassIcon size={17} aria-hidden="true"/><input type="search" aria-label="Search Article Room" placeholder="Search articles…" value={query} onChange={event=>{setQuery(event.target.value);setSection("library");}}/></div></AdminTopbar>

    <main id="main" className={`${shell.main} ${a.sectionMain}`}><div className={s.room}><h1 className={s.sr}>{section==="overview"?"Article Room":sections.find(item=>item.id===section)?.label??"Search articles"}</h1><div className={s.workspaceHeader}><div><h2>{section==="overview"?"Article Room":section==="creator"?"Creator Room":section==="library"?"Search articles":kinds[section as ArticleKind]+(section==="news"?"":"s")}</h2></div><AdminButton icon={PlusIcon} onClick={()=>create()} disabled={!restored||restricted&&!fixedAuthor}>New article</AdminButton></div>{workspace.error&&<p role="alert" className={s.saveError}>{workspace.error}</p>}

      

      {section==="creator"&&<>{recap&&<AdminPanel title={recap.name} icon={ArticleIcon}
        action={<AdminButton icon={PencilSimpleIcon} disabled={!restored||restricted&&!fixedAuthor} onClick={startRecap}>Start event recap</AdminButton>}>
        <p>The news draft opens with the event page in its sources.</p>
      </AdminPanel>}{!restricted&&<ArticleTopics topics={topics} articles={records} disabled={!restored||workspace.saving} onSave={workspace.saveTopic} onCreate={create}/>}<ArticleAuthors authors={restricted?workspace.authors.filter(author=>author.accountId===actor):workspace.authors} media={catalog.media} disabled={!restored||workspace.saving} onSave={workspace.saveAuthor} canAdd={!restricted} canManageAccess={data.role==="owner"}/>{showMcpConnection&&<ArticleMcpConnection/>}</>}

      {section==="overview"?<>

        <div className={s.metrics}><AdminMetric label="Total articles" value={records.length} detail={`${published} published · ${records.length-published} drafts or other statuses`} icon={ArticleIcon} footer={<div className={s.metricFooter}><span>{topicRows.length} topics</span><button onClick={()=>navigate("library")}>Browse articles<ArrowRightIcon size={13} aria-hidden="true"/></button></div>}/>{(["blog","news","guide"] as const).map(type=><AdminMetric key={type} label={type==="blog"?"Blogs":type==="news"?"News":"Guides"} value={records.filter(row=>row.kind===type).length} detail={`${records.filter(row=>row.kind===type&&row.state==="published").length} published articles`} icon={type==="guide"?BookOpenIcon:type==="news"?NewspaperIcon:ArticleIcon} footer={<button className={s.inlineAction} onClick={()=>navigate(type)}>Browse {type==="guide"?"guides":`${type === "news" ? "news" : "blogs"}`}<ArrowRightIcon size={13} aria-hidden="true"/></button>}/>)}</div>

        <ArticleAnalytics key={section} articles={records} topics={topics} statistics={statistics} onOpen={open} onTopic={(id,kind)=>{navigate(kind);setTopicFilter(id);}}/><div className={s.categoryTiles}>{(["blog","news","guide"] as const).map(type=><button key={type} onClick={()=>navigate(type)}><strong>{kinds[type]}</strong><span>{records.filter(row=>row.kind===type).length} articles · Browse collection</span><ArrowRightIcon size={20} aria-hidden="true"/></button>)}</div><div className={s.overviewColumns}><AdminPanel title="Recent articles" icon={NotePencilIcon} action={<AdminButton variant="ghost" onClick={()=>navigate("library")} icon={ArrowRightIcon}>View library</AdminButton>}><div className={s.recentArticles}>{records.slice(0,3).map(row=><div key={row.id} className={s.recentCard}><CoverImage image={row.editor?.banner??null}/><span><small>{kinds[row.kind]} · {topicName(row.topic.toLowerCase())}</small><strong>{row.title}</strong><span>{row.author} · {date(row.date)}</span></span><AdminButton variant="ghost" icon={PencilSimpleIcon} aria-label={`Edit ${row.title}`} onClick={()=>open(row.id)}/></div>)}</div></AdminPanel><AdminPanel title="Content mix" icon={SquaresFourIcon} detail={<AdminBadge>{records.length} articles</AdminBadge>}><AdminDistribution label="Articles" rows={(["news","guide","blog"] as const).map((type,index)=>({label:kinds[type],value:records.filter(row=>row.kind===type).length,color:["#17a17c","#51c49b","#9ee5c8"][index]}))} onSelect={label=>navigate(label==="News"?"news":label==="Guide"?"guide":"blog")}/></AdminPanel></div>

        <div className={s.overviewColumns}><AdminPanel title="Topics at a glance" icon={TagIcon}><div className={s.topicOverview}>{topicRows.map(topic=><button key={topic.id} type="button" onClick={()=>{navigate(records.find(row=>row.topic.toLowerCase()===topic.id)?.kind??"news");setTopicFilter(topic.id);}}><span>{topic.label}<strong>{topic.value}</strong></span><span className={s.topicTrack}><i style={{width:`${topic.value/Math.max(1,records.length)*100}%`}}/></span></button>)}</div></AdminPanel><AdminPanel title="Most viewed articles" icon={EyeIcon}><div className={s.mostViewed}>{[...records].filter(row=>statistics?.byArticle[row.id]?.views!==null&&statistics?.byArticle[row.id]?.views!==undefined).sort((a,b)=>(statistics?.byArticle[b.id]?.views??0)-(statistics?.byArticle[a.id]?.views??0)).slice(0,3).map(row=><button type="button" key={row.id} onClick={()=>open(row.id)}><span>{row.title}</span><strong>{statistics?.byArticle[row.id]?.views}</strong></button>)}{!statistics?.viewsAvailable&&<AdminEmpty title="Views unavailable" detail="Article view data is not available."/>}</div></AdminPanel></div>

      </>:<>{["blog","news","guide"].includes(section)&&<><div className={s.metrics}><AdminMetric label="Articles" value={categoryRows.length} icon={ArticleIcon}/><AdminMetric label="Yes · helpful" value={total("yes")??"—"} icon={ThumbsUpIcon}/><AdminMetric label="No · not helpful" value={total("no")??"—"} icon={ThumbsDownIcon}/><AdminMetric label="Highest page views" value={statistics?.viewsAvailable?highest:"—"} icon={EyeIcon}/></div></>}

        <AdminPanel title={section==="creator"?"Saved drafts":"Browse articles"} icon={ArticleIcon} action={section!=="creator"&&<div className={s.viewSwitch} role="group" aria-label="Article view"><button type="button" aria-pressed={view==="grid"} aria-label="Card view" onClick={()=>setView("grid")}><SquaresFourIcon size={18} aria-hidden="true"/></button><button type="button" aria-pressed={view==="list"} aria-label="Compact view" onClick={()=>setView("list")}><ListIcon size={18} aria-hidden="true"/></button></div>}>

          <div className={s.filters}><label className={s.search}><MagnifyingGlassIcon size={18} aria-hidden="true"/><input type="search" aria-label="Search articles" placeholder="Search title, author or topic…" value={query} onChange={event=>setQuery(event.target.value)}/></label><AdminSelect label="Content type" disabled={section!=="creator"&&section!=="library"} value={section==="creator"||section==="library"?kind:section} onChange={value=>{setKind(value);setTopicFilter("all");}} options={[{value:"all",label:"All types"},...Object.entries(kinds).map(([value,label])=>({value,label}))]}/>{section!=="creator"&&<AdminSelect label="Status" value={status} onChange={setStatus} options={[{value:"all",label:"All statuses"},...states.map(value=>({value,label:value}))]}/>}</div>

          <div className={s.topicButtons}><button type="button" aria-pressed={topicFilter==="all"} onClick={()=>setTopicFilter("all")}>All topics</button>{Array.from(new Map(topics.filter(topic=>scopedKind==="all"||topic.kind===scopedKind).sort((a,b)=>Number(a.kind===topicKind)-Number(b.kind===topicKind)).map(topic=>[topic.id,topic])).values()).map(topic=><button type="button" key={topic.id} aria-pressed={topicFilter===topic.id} onClick={()=>setTopicFilter(topic.id)}>{topic.label}</button>)}</div>

        <div className={s.resultsHeader}><p role="status">{filtered.length} {filtered.length===1?"article":"articles"}{topicFilter!=="all"?` · ${topicName(topicFilter)}`:""}</p>{section!=="creator"&&<AdminSelect label="Sort articles" value={sort} onChange={setSort} options={[{value:"latest",label:"Published date · newest first"},{value:"views",label:"Most viewed"},{value:"yes",label:"Most Yes votes"},{value:"no",label:"Most No votes"}]}/>}</div>

        {collection(filtered,section==="creator"?"drafts":"browse",section==="creator"?5:10)}
        </AdminPanel>
        {section==="creator"&&<AdminPanel title="Published articles" icon={ArticleIcon} detail="Published date · newest first">{collection(publishedRows,"published",10)}</AdminPanel>}

      {section!=="creator"&&<ArticleAnalytics key={section} articles={categoryRows} topics={topics} statistics={statistics} onOpen={open} onTopic={(id,kind)=>{navigate(kind);setTopicFilter(id);}}/>}</>}

    </div></main>{deleting&&<AlertDialog.Root open onOpenChange={open=>{if(!open&&!deleteBusy)setDeleting(null);}}><AlertDialog.Portal><AlertDialog.Overlay className={s.deleteOverlay}/><AlertDialog.Content className={`${adminSans.variable} ${adminMono.variable} ${s.deleteDialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode}><AlertDialog.Title>Delete article?</AlertDialog.Title><AlertDialog.Description><strong>{deleting.title||"Untitled article"}</strong> will be permanently deleted from the Article Room{publishedPath(deleting)?" and its published URL will stop working":""}. This cannot be undone.</AlertDialog.Description><div className={s.deleteActions}><AlertDialog.Cancel asChild><AdminButton variant="secondary" disabled={deleteBusy}>Keep article</AdminButton></AlertDialog.Cancel><AdminButton disabled={deleteBusy} aria-busy={deleteBusy} onClick={()=>void confirmDelete()}>{deleteBusy?"Deleting...":"Delete permanently"}</AdminButton></div></AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root>}{creating&&<ArticleCreate initialKind={creating} topics={topics} onClose={()=>setCreating(null)} onContinue={article=>{setCreating(null);setEditing(restricted?{...article,author:fixedAuthor??""}:article);}} onReturnFocus={()=>createOpener.current?.focus()}/>} {editing&&<ArticleEditor key={editing.id} initial={editing} publishedArticle={records.find(row=>row.id===editing.id)?.publishedEditor} catalog={{...catalog,authors:Array.from(new Set([...workspace.authors.map(authorLabel),...records.map(row=>row.author)]))}} topics={topics} articles={[...records,...relatedArticles.filter(row=>!records.some(own=>own.id===row.id))]} onClose={()=>setEditing(null)} onApply={apply} onPublish={restricted?undefined:workspace.publishArticle} lockedAuthor={restricted?fixedAuthor:undefined} onRemove={restricted?undefined:async(id)=>{await workspace.deleteArticle(id);}}/>}</div></AdminAppearanceContext.Provider>;

}



