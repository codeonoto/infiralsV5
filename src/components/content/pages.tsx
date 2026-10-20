import { ArticleText } from "./article-text";
import { ArticleActions } from "./article-actions";
import Link from "next/link";
import { Nunito_Sans } from "next/font/google";
import { ArrowDownIcon, ArrowLeftIcon, ArrowUpRightIcon, BookOpenIcon, NewspaperIcon } from "@phosphor-icons/react/dist/ssr";
import { topicLabels, type ContentCard, type ContentKind, type ContentTopic, type PublicArticle } from "@/lib/content/types";
import { ContentCatalog, ContentCardView } from "./catalog";
import { ArticleReferences, ContentBlocks, ContentImage, type ContentSlots } from "./blocks";
import { GuideContents } from "../dev/content-c1/guide-contents";
import { ArticleIllustration } from "./article-illustration";
import { formatContentDate } from "@/lib/content/format";
import { TeamText } from "./team-text";
import { articleSubheading } from "@/lib/content/headings";
import { BmsdHeroVisual, bmsdArticleDate } from "./bmsd-hero";
import base from "../ui/page-design.module.css";
import s from "../dev/content-c1/content-prototype.module.css";
import h from "../dev/content-c1/guides-home.module.css";
import m from "../dev/content-c1/minecraft-guides.module.css";
import n from "../dev/content-c1/news-home.module.css";
import g from "../dev/content-c1/guide-article.module.css";
import r from "../dev/content-c1/roundup-article.module.css";
import c from "./content.module.css";
import theme from "./themes.module.css";

const homeFont = Nunito_Sans({ subsets: ["latin"], variable: "--guides-font", display: "swap" });
const guideFont = Nunito_Sans({ subsets: ["latin"], variable: "--font-guide", display: "swap" });
const newsFont = Nunito_Sans({ subsets: ["latin"], variable: "--roundup-body", display: "swap" });


export function ContentFrame({ children, topic = "minecraft" }: { children: React.ReactNode; topic?: ContentTopic }) {
  return <main id="main" className={`${base.page} ${s.page} ${s.guidePage} ${c.content} ${theme.theme}`} data-topic={topic}><div className={s.shell}>{children}</div></main>;
}
export function ContentReviewIndex({ cards }: { cards: ContentCard[] }) {
  return <ContentFrame><div className={`${h.home} ${homeFont.variable}`}><header className={`${h.sectionInner} ${c.reviewHeader}`}><h1>Private draft review</h1><p>Approved cover illustrations for six guides and one news story.</p></header><ContentCatalog cards={cards.filter(card => card.kind === "guide")} kind="guide" /><ContentCatalog cards={cards.filter(card => card.kind === "news")} kind="news" /></div></ContentFrame>;
}
export function ContentIndex({ kind, cards, topic, newsAvailable = false, linkPrefix = "" }: { kind: ContentKind; cards: ContentCard[]; topic?: ContentTopic; newsAvailable?: boolean; linkPrefix?: string }) {
  if (kind === "guide" && topic) return <ContentFrame topic={topic}><div className={`${h.home} ${m.topicPage} ${homeFont.variable} ${c.indexTheme}`}><header className={`${m.header} ${c.topicHeader}`}><div className={h.sectionInner}><Link className={`${m.back} ${c.topicLink}`} href={`${linkPrefix}/guides`}><ArrowLeftIcon size={17} aria-hidden="true" />All guides</Link><div className={m.headingRow}><div><a className={`${m.topicPill} ${c.topicPill}`} href="#topic-guides">{topicLabels[topic]}</a><h1>{topicLabels[topic]} guides.</h1><p>Choose a guide for your next project.</p></div><span className={`${m.collectionCount} ${c.collectionCount}`}><strong>{String(cards.length).padStart(2, "0")}</strong><span>available<br />{cards.length === 1 ? "guide" : "guides"}</span></span></div></div></header><section id="topic-guides" className={m.collection} aria-label={`${topicLabels[topic]} guides`}><div className={`${h.sectionInner} ${m.guideLayout}`}>{cards.map((card, index) => index === 0 ? <article className={`${m.startGuide} ${c.featuredCard}`} key={card.id}><div className={`${m.cardHeading} ${c.featuredBand}`}><span>Start here</span><span>Guide</span></div>{card.hero && <div className={m.artwork}><ContentImage media={card.hero} priority /></div>}<div className={m.startCopy}><span className={`${m.label} ${c.topicLink}`}>{topicLabels[topic]}</span><h2>{card.title}</h2><p>{card.summary}</p><div className={m.startActions}><Link className={h.primary} href={card.path}>Read the guide <span><ArrowUpRightIcon size={18} aria-hidden="true" /></span></Link></div></div></article> : <article className={`${m.nextGuide} ${c.featuredCard}`} key={card.id}><div className={`${m.nextHeading} ${c.featuredBand}`}><span>Next guide</span><span>Guide</span></div>{card.hero && <ContentImage media={card.hero} />}<div className={m.nextCopy}><h2><Link href={card.path}>{card.title}</Link></h2><p>{card.summary}</p></div></article>)}</div></section></div></ContentFrame>;
  if (kind === "news") {
    const roundup = cards.find(card => card.format === "weekly-roundup");
    return <ContentFrame topic={topic ?? "esports"}><div className={`${h.home} ${n.newsPage} ${homeFont.variable} ${c.indexTheme}`}><header className={n.masthead}><div className={h.sectionInner}><div className={n.deskLine}><span><NewspaperIcon size={18} aria-hidden="true" />INFIRALS / News</span>{topic && <Link href={`${linkPrefix}/news`}>All news</Link>}</div><h1>{topic ? `${topicLabels[topic]} news` : "Gaming news"} <span>&amp; updates.</span></h1><p>Game updates, creator platforms and esports. Each story links to its sources.</p><nav className={n.coverage} aria-label="News desks">{Array.from(new Set(cards.map(c => c.topic))).map(desk => <Link key={desk} href={`${linkPrefix}/news/${desk}`}>{topicLabels[desk]}</Link>)}</nav></div></header><div className={n.desk}><div className={`${h.sectionInner} ${n.deskLayout}`}><ContentCatalog cards={cards} kind="news" topic={topic} />{roundup && <aside className={n.roundup}><div className={n.roundupHeading}><span>Esports</span><span>Weekly roundup</span></div><div className={n.roundupCopy}><h2>{roundup.title}</h2><p>{roundup.summary}</p><Link className={h.outline} href={roundup.path}>Read the roundup <ArrowUpRightIcon size={18} aria-hidden="true" /></Link></div></aside>}</div></div></div></ContentFrame>;
  }
  return <ContentFrame><div className={`${h.home} ${homeFont.variable} ${c.indexTheme}`}><header className={h.hero}><div className={h.heroInner}><div className={h.heroCopy}><span className={h.eyebrow}><BookOpenIcon size={17} aria-hidden="true" />The INFIRALS guide collection</span><p className={h.heroKicker}>For your first server, video or tournament.</p><h1>Find a guide<br />for your<br /><span>next project.</span></h1><div className={h.actions}><a className={h.primary} href="#guide-library">Browse guides <span><ArrowDownIcon size={18} aria-hidden="true" /></span></a></div></div><div className={h.heroCards} aria-hidden="true"><div className={h.orbit} />{Array.from(new Set(cards.map(card => card.topic))).map(topic => { const card = cards.find(c => c.topic === topic)!; return <div className={`${h.floatingCard} ${c.floatingTopic} ${theme.theme}`} data-topic={topic} data-card={topic} key={topic}><div>{topicLabels[topic]}</div><strong>{card.title}</strong><span className={h.floatingTag}>Guides</span><span className={h.floatingFooter}>Read the collection</span></div>; })}</div></div></header><ContentCatalog cards={cards} kind="guide" />{newsAvailable && <section className={h.ending}><h2>Looking for<br />gaming news?</h2><Link className={h.outline} href={`${linkPrefix}/news`}>Browse News <ArrowUpRightIcon size={18} aria-hidden="true" /></Link></section>}</div></ContentFrame>;
}

function ArticleMeta({ article }: { article: PublicArticle }) {
  return <dl className={`${g.meta} ${c.byline}`}><div><dt>By</dt><dd>{article.contributors.map(person => person.name).join(", ") || "TBD"}</dd></div>{article.id === "N-ES-BMSD-2026" && <div><dt>Article date</dt><dd><time dateTime={bmsdArticleDate}>18/10/2026</time></dd></div>}</dl>;
}
function RoundupPreviews() {
  return <aside className={c.roundupPreviews} aria-label="Roundup previews">{[
    { week: "This week", title: "Next esports roundup", note: "Layout preview. No additional edition has been prepared." },
    { week: "Last week", title: "Previous esports roundup", note: "Layout preview. No earlier edition is available." },
  ].map((item, index) => <section key={item.week}><h2>{item.week}</h2><div className={c.previewWindow}><div className={c.windowBar}><span>{index === 0 ? "01" : "02"} · ROUNDUP</span><span>PREVIEW</span></div><div className={c.windowCopy}><NewspaperIcon size={25} aria-hidden="true" /><h3>{item.title}</h3><p>{item.note}</p></div></div></section>)}</aside>;
}
export function ContentArticle({ article, breadcrumbs, previewRoundups = false, bodySlots, hideResultSummary = false }: { article: PublicArticle; breadcrumbs: { label: string; href: string }[]; previewRoundups?: boolean; bodySlots?: ContentSlots; hideResultSummary?: boolean }) {
  const teams = article.kind === "news";
  const entries = [...article.body.flatMap(block => {
    if (block.type !== "step" && block.type !== "heading") return [];
    if (block.type === "heading" && block.level === 3) return [{ id: block.id, ...articleSubheading(article, block) }];
    const title = article.kind === "news" && block.type === "heading" && block.level === 2
      ? `${article.body.filter(item => item.type === "heading" && item.level === 2).indexOf(block) + 1}. ${block.title}`
      : block.title;
    return [{ id: block.id, title }];
  }), { id: "sources", title: "Sources & evidence" }, ...(article.corrections.length ? [{ id: "corrections", title: "Corrections" }] : []), ...(article.related.length ? [{ id: "related", title: "Related reading" }] : [])];
  const crumbs = <nav className={article.kind === "guide" ? g.breadcrumb : r.breadcrumb} aria-label="Breadcrumb">{breadcrumbs.map((b, i) => i === breadcrumbs.length - 1 ? <span key={b.href} aria-current="page"><TeamText text={b.label} enabled={teams} /></span> : <Link key={b.href} href={b.href}>{b.label} /</Link>)}</nav>;
  if (article.kind === "guide") return <ContentFrame topic={article.topic}><div className={`${g.guide} ${guideFont.variable} ${c.articleTheme}`}>
    {article.hero && <div className={`${g.hero} ${article.hero.id.startsWith("cover-") ? `${c.articleCover} ${c.guideCover}` : ""}`}><ContentImage media={article.hero} priority /></div>}
    <div className={g.articleWorld}><div className={g.reading}><header className={g.header}>{crumbs}<span className={g.chapter}>{topicLabels[article.topic]} · Guide</span><h1>{article.title}</h1><p className={g.lead}>{article.summary}</p><ArticleMeta article={article} /></header><GuideContents entries={entries} className={c.articleToc} /><article className={`${s.prose} ${g.body} ${c.readingBody}`}>{article.guide && <div className={g.overview}><h2>Before you start</h2><p><ArticleText text={article.guide.outcome} /></p><ul>{article.guide.prerequisites.map(p => <li key={p}><ArticleText text={p} /></li>)}</ul></div>}<ArticleIllustration articleId={article.id} /><ContentBlocks article={article} slots={bodySlots} />{article.guide && <section><h2>Troubleshooting</h2><p><ArticleText text={article.guide.troubleshooting} /></p></section>}<ArticleReferences article={article} /><ArticleActions articleId={article.id} title={article.title} path={article.path} /></article>{article.related.length > 0 && <aside className={g.next} aria-label="Continue learning">{article.related.map(card => <ContentCardView key={card.id} card={card} />)}</aside>}</div></div></div></ContentFrame>;
  const heroCopy = <>{crumbs}<p className={r.kicker}>{article.news?.region} · {topicLabels[article.topic]}</p><h1><TeamText text={article.title} enabled={teams} /></h1><p className={r.heroLead}><TeamText text={article.summary} enabled={teams} /></p><a className={r.heroLink} href={"#" + entries[0].id}>Start reading <ArrowDownIcon size={19} aria-hidden="true" /></a>{article.news?.period && <p className={c.editionPeriod}>Coverage: <time dateTime={article.news.period.start}>{formatContentDate(article.news.period.start)}</time> – <time dateTime={article.news.period.end}>{formatContentDate(article.news.period.end)}</time></p>}</>;
  return <ContentFrame topic={article.topic}><div className={c.articleTheme + " " + r.roundup + " " + c.newsArticle + " " + guideFont.variable + " " + newsFont.variable}>
    {article.hero && <div className={c.articleCover}><ContentImage media={article.hero} priority /></div>}
    <header className={r.hero + " " + c.newsHero + (article.id === "N-ES-BMSD-2026" ? " " + c.bmsdHero : "")}><div className={r.heroInner + " " + c.newsHeroInner}>{article.id === "N-ES-BMSD-2026" ? <div className={c.bmsdCopy}>{heroCopy}</div> : heroCopy}{article.id === "N-ES-BMSD-2026" && <BmsdHeroVisual />}</div></header>
    <div className={r.readingWorld}><div className={r.layout + " " + c.newsLayout}><GuideContents entries={entries} className={r.contents + " " + c.articleToc} /><article className={r.article + " " + c.readingBody}>
      <ArticleMeta article={article} />{article.news && <aside className={r.disclosure}><p>{article.news.status}<br />{teams ? article.news.uncertainty.replace(" Credits TBD; release not authorized.", "") : article.news.uncertainty}</p></aside>}
      <ContentBlocks article={article} slots={bodySlots} />
      {!hideResultSummary && article.news && article.news.results.length > 0 && <div className={c.tablePanel}><div className={c.dataTable} role="region" tabIndex={0} aria-label="Results, horizontally scrollable"><table><caption>Verified results</caption><thead><tr><th scope="col">Game / event</th><th scope="col">Organizer</th><th scope="col">Outcome</th><th scope="col">Source</th></tr></thead><tbody>{article.news.results.map((result, i) => <tr key={i}><th scope="row">{result.game} / {result.event}</th><td>{result.organizer}</td><td><TeamText text={result.outcome} enabled={teams} /></td><td><a href={article.sources.find(source => source.id === result.sourceId)!.url}>Official result</a></td></tr>)}</tbody></table></div></div>}
      <ArticleReferences article={article} /><ArticleActions articleId={article.id} title={article.title} path={article.path} />
    </article>{previewRoundups && <RoundupPreviews />}</div></div><div className={r.footerBuffer} aria-hidden="true" />
  </div></ContentFrame>;
}
