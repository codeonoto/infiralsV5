import Link from "next/link";
import { Landscape } from "@/components/content/landscape";
import { DynaPuff, Nunito_Sans } from "next/font/google";
import { ArrowRightIcon, ArrowUpIcon, ArrowUpRightIcon, BookOpenIcon, CalendarDotsIcon, CheckCircleIcon, ClockIcon, GlobeHemisphereEastIcon, SparkleIcon, SpinnerGapIcon, TrophyIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import { GuideContents } from "./guide-contents";
import r from "./roundup-article.module.css";

const display = DynaPuff({ subsets: ["latin"], weight: "600", variable: "--roundup-display", display: "swap" });
const sans = Nunito_Sans({ subsets: ["latin"], variable: "--roundup-body", display: "swap" });
const entries = [
  { id: "roundup-coverage", title: "This edition" },
  { id: "roundup-results", title: "Results" },
  { id: "roundup-context", title: "Event context" },
  { id: "roundup-next", title: "Upcoming events" },
  { id: "roundup-sources", title: "Sources & checks" },
  { id: "roundup-corrections", title: "Corrections" },
  { id: "roundup-reading", title: "Related reading" },
  { id: "roundup-buttons", title: "Button styles · preview" },
];

function RoundupButtonPreview() {
  return <section id="roundup-buttons" className={r.buttonPreview} aria-labelledby="roundup-buttons-title">
    <span className={r.sectionLabel}>Development-only · UI samples</span>
    <h2 id="roundup-buttons-title">Buttons & links</h2>
    <p>Try the working links in this local preview. Disabled and loading buttons are samples.</p>
    <div className={r.buttonGrid}>
      <div><span>Primary</span><a className={r.control} data-variant="primary" href="#roundup-coverage">Start reading <span className={r.controlIcon} aria-hidden="true"><ArrowRightIcon size={18} /></span></a></div>
      <div><span>Secondary · soft</span><Link className={r.control} data-variant="secondary" href="/dev/content-c1/news">Browse News</Link></div>
      <div><span>Outline</span><a className={r.control} data-variant="outline" href="#roundup-sources">View sources <span className={r.controlIcon} aria-hidden="true"><BookOpenIcon size={18} /></span></a></div>
      <div><span>Text · underline</span><a className={r.control} data-variant="text" href="#roundup-corrections">Corrections & review <ArrowRightIcon size={18} aria-hidden="true" /></a></div>
      <div><span>Disabled</span><button className={r.control} data-variant="primary" type="button" disabled>Next edition unavailable</button></div>
      <div><span>Loading · sample</span><button className={r.control} data-variant="secondary" type="button" disabled><SpinnerGapIcon size={18} aria-hidden="true" /> Loading sample</button></div>
      <div><span>Icon only</span><a className={r.control} data-variant="icon" href="#roundup-coverage" aria-label="Back to this edition"><ArrowUpIcon size={20} aria-hidden="true" /></a></div>
    </div>
  </section>;
}

export function RoundupArticle() {
  return <div className={`${r.roundup} ${display.variable} ${sans.variable}`}>
    <header className={r.hero}>
      <Landscape />
      <div className={r.heroInner}>
        <nav className={r.breadcrumb} aria-label="Breadcrumb"><Link href="/dev/content-c1/news">News</Link><span>/</span><span>Esports weekly roundup</span></nav>
        <p className={r.kicker}>India & beyond · Esports</p>
        <h1>Esports,<br /><span>this week.</span></h1>
        <p className={r.heroLead}>A weekly edition for selected results<br />from India and around the world.</p>
        <a className={r.heroLink} href="#roundup-coverage">Explore this edition <span><ArrowRightIcon size={19} aria-hidden="true" /></span></a>
      </div>
      <div className={r.editionCalendar} aria-label="Weekly edition calendar: Monday to Sunday coverage, dates to be confirmed">
        <span className={r.calendarBinding} aria-hidden="true" /><span className={r.calendarBinding} aria-hidden="true" />
        <div className={r.calendarTop}>Weekly edition</div>
        <div className={r.calendarFace}>
          <span className={r.calendarEyebrow}>Coverage period</span>
          <strong>MON<span>to</span>SUN</strong>
          <p>Dates to be confirmed</p>
          <div><span>Sunday edition</span><small>Development preview</small></div>
        </div>
      </div>
      <span className={r.artNote}>Original vector landscape · development artwork</span>
    </header>
    <div className={r.introduction}><p>Esports weekly roundup</p><strong>Selected events from Monday to Sunday.</strong><span>Development layout · no actual week or events reported</span></div>
    <div className={r.readingWorld}>
    <div className={r.layout}>
      <GuideContents entries={entries} className={r.contents} />
      <article className={r.article}>
        <div className={r.meta}><div><span>Written by</span><strong>Contributor TBD</strong></div><div><span>Coverage period</span><strong>Monday–Sunday · dates TBD</strong></div><div><span>Published / updated</span><strong>Not published</strong></div></div>
        <section id="roundup-coverage"><span className={r.sectionLabel}>01 / This edition</span><h2>This week’s<br />selected events.</h2><p className={r.lead}>The roundup will cover selected esports events in India and around the world, with context for each result.</p><p>Each planned Sunday edition covers Monday to Sunday. This preview has no confirmed coverage dates or reporting cutoff. No events, scores, winners, roster changes or quotes have been researched or reported.</p>
          <div className={r.quickRead}>
            <div className={r.windowCard} data-tone="peach"><div className={r.windowBar}><span>01 · Coverage</span><XIcon size={12} aria-hidden="true" /></div><div className={r.windowCopy}><span className={r.windowIcon}><GlobeHemisphereEastIcon size={25} aria-hidden="true" /></span><div><h3>The coverage</h3><p>Selected India and global events. Actual games and tournaments are pending.</p></div></div></div>
            <div className={r.windowCard} data-tone="terracotta"><div className={r.windowBar}><span>02 · Results</span><XIcon size={12} aria-hidden="true" /></div><div className={r.windowCopy}><span className={r.windowIcon}><TrophyIcon size={25} aria-hidden="true" /></span><div><h3>The results</h3><p>Space for verified results, standings and their effect on the next stage.</p></div></div></div>
            <div className={r.windowCard} data-tone="butter"><div className={r.windowBar}><span>03 · Coming up</span><XIcon size={12} aria-hidden="true" /></div><div className={r.windowCopy}><span className={r.windowIcon}><CalendarDotsIcon size={25} aria-hidden="true" /></span><div><h3>Upcoming events</h3><p>Space for confirmed dates, timezones and official broadcasts.</p></div></div></div>
          </div>
        </section>
        <section id="roundup-results"><span className={r.sectionLabel}>02 / The scoreboard</span><h2>Results.</h2><p>Each selected event will have a result and an official source.</p><div className={r.tableWrap} role="region" aria-label="Illustrative results table, horizontally scrollable" tabIndex={0}><table><caption>Layout fields only · no results entered</caption><thead><tr><th>Game / event</th><th>Region / period</th><th>Outcome</th><th>Evidence</th></tr></thead><tbody><tr><th scope="row">Event selection pending</th><td>Not selected</td><td>Not reported</td><td>Official result required</td></tr><tr><th scope="row">Additional event slot</th><td>Not selected</td><td>Not reported</td><td>Official result required</td></tr></tbody></table></div><p className={r.caption}>Event dates, final score, stage and official source will be recorded for each real item. These rows are not event reports.</p></section>
        <section id="roundup-context"><span className={r.sectionLabel}>03 / Event context</span><h2>What the result means.</h2><div className={r.story}><span>Story placement · illustrative</span><h3>Event summary and qualification.</h3><p>Each event summary will explain the verified result, competition format and any confirmed qualification implications. Editorial interpretation will be labelled separately.</p><div className={r.storyNotes}><p><strong>What happened</strong><br />Official event and result pending.</p><p><strong>Why it matters</strong><br />Context requires a verified format and source.</p></div><small>Source link, event date and last check: pending.</small></div><div className={r.disclosure}><CheckCircleIcon size={23} aria-hidden="true" /><p><strong>A note on verification</strong><br />No event research was performed for this C1 layout. No winner, prize, qualification or first-hand reporting claim is made.</p></div></section>
        <section id="roundup-next"><span className={r.sectionLabel}>04 / Upcoming events</span><h2>Next on the calendar.</h2><p>Only confirmed upcoming fixtures belong here. Changes and cancellations will remain visible.</p><div className={r.calendar}><CalendarDotsIcon size={34} aria-hidden="true" /><div><h3>Schedule awaiting selection</h3><p>Event · date · original timezone · IST conversion · official broadcast</p><span>No fixture or watch link has been supplied.</span></div></div></section>
        <section id="roundup-sources"><span className={r.sectionLabel}>05 / Sources & checks</span><h2>Sources and verification.</h2><p>Each story will link directly to its official announcement, organizer results or confirmed schedule. No placeholder link is presented as evidence.</p><dl className={r.sourceList}><div><dt>Primary sources</dt><dd>Pending event selection</dd></div><div><dt>Facts checked as of</dt><dd>Not checked · timestamp pending</dd></div><div><dt>Coverage dates & timezone</dt><dd>Pending the actual edition</dd></div><div><dt>Media rights & credits</dt><dd>Original decorative vector art only; event media not supplied</dd></div></dl></section>
        <section id="roundup-corrections"><span className={r.sectionLabel}>06 / Corrections</span><h2>Corrections to this edition.</h2><p>This edition is unpublished and has no corrections. A material correction will record what changed, why, when and the source. The original publication date will stay visible.</p></section>
        <section id="roundup-reading" className={r.related}><span className={r.sectionLabel}>07 / Related reading</span><h2>Related guides and news.</h2><p>Browse the planned esports guides or return to the News preview.</p><div><Link className={r.control} data-variant="primary" href="/dev/content-c1/guides">Explore guide briefs <span className={r.controlIcon} aria-hidden="true"><ArrowUpRightIcon size={18} /></span></Link><Link className={r.control} data-variant="text" href="/dev/content-c1/news">Back to News <ArrowRightIcon size={18} aria-hidden="true" /></Link></div></section>
        <RoundupButtonPreview />
      </article>
      <aside className={r.editionNote} aria-label="About this edition"><ClockIcon size={22} aria-hidden="true" /><h2>Good to know</h2><p>A roundup brings several verified stories into one edition. It is not a live score feed.</p><span>Coverage & contributor details remain pending.</span></aside>
    </div>
    </div>
    <div className={r.ending}><SparkleIcon size={25} aria-hidden="true" /><p>Looking for another edition?<br /><strong>Browse the News preview.</strong></p><Link className={r.control} data-variant="outline" href="/dev/content-c1/news">Return to News <span className={r.controlIcon} aria-hidden="true"><ArrowRightIcon size={18} /></span></Link></div>
    <div className={r.footerBuffer} aria-hidden="true" />
  </div>;
}
