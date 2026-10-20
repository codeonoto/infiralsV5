import Link from "next/link";
import { Nunito_Sans } from "next/font/google";
import { ArrowUpRightIcon, CalendarDotsIcon, CubeIcon, MicrophoneIcon, NewspaperIcon, TrophyIcon } from "@phosphor-icons/react/dist/ssr";
import h from "./guides-home.module.css";
import n from "./news-home.module.css";

const font = Nunito_Sans({ subsets: ["latin"], variable: "--guides-font", display: "swap" });

export function NewsHome() {
  return <div className={`${h.home} ${n.newsPage} ${font.variable}`}>
    <header className={n.masthead}><div className={h.sectionInner}>
      <div className={n.deskLine}><span><NewspaperIcon size={18} aria-hidden="true" />INFIRALS / News</span><span>Development preview</span></div>
      <h1>Gaming news <span>&amp; updates.</span></h1>
      <p>Game updates, creator platforms and esports. Each published story will link to its sources.</p>
      <ul className={n.coverage} aria-label="Planned news coverage"><li><CubeIcon size={19} aria-hidden="true" />Minecraft</li><li><MicrophoneIcon size={19} aria-hidden="true" />Creators</li><li><TrophyIcon size={19} aria-hidden="true" />Esports</li></ul>
    </div></header>

    <div className={n.desk}><div className={`${h.sectionInner} ${n.deskLayout}`}>
      <section className={n.latest} aria-labelledby="latest-news-title">
        <div className={n.feedHeading}><h2 id="latest-news-title">Latest stories</h2><span>0 published</span></div>
        <div className={n.emptyFeed}><span className={n.paperIcon}><NewspaperIcon size={43} weight="duotone" aria-hidden="true" /></span><h3>No stories published yet.</h3><p>Minecraft news, creator updates and esports reports will appear here once they are researched and verified.</p><small>This preview contains no reported events or announcements.</small></div>
      </section>

      <aside className={n.roundup} aria-labelledby="roundup-preview-title">
        <div className={n.roundupHeading}><span>Esports</span><span>Layout preview</span></div>
        <div className={n.roundupCopy}>
          <h2 id="roundup-preview-title">Esports weekly<br />roundup</h2>
          <p>The planned Sunday roundup brings selected esports results and event context into a single read.</p>
          <div className={n.coverageWindow}><CalendarDotsIcon size={25} aria-hidden="true" /><div><strong>Monday to Sunday</strong><span>Coverage dates not selected</span></div></div>
          <Link className={`${h.outline} ${n.previewButton}`} href="/dev/content-c1/roundup">Preview the roundup <span><ArrowUpRightIcon size={18} aria-hidden="true" /></span></Link>
          <small>Format preview only. No results have been reported.</small>
        </div>
      </aside>
    </div></div>
  </div>;
}
