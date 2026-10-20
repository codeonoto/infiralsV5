import Link from "next/link";
import { Nunito_Sans } from "next/font/google";
import { ArrowDownIcon, ArrowUpRightIcon, BookOpenIcon, CubeIcon, MicrophoneIcon, SparkleIcon, TrophyIcon } from "@phosphor-icons/react/dist/ssr";
import h from "./guides-home.module.css";
import { GuidesLibrary } from "./guides-library";
import { GuideRequestPreview } from "./guide-request-preview";

const font = Nunito_Sans({ subsets: ["latin"], variable: "--guides-font", display: "swap" });
const root = "/dev/content-c1";
function HeroCards() {
  return <div className={h.heroCards} aria-hidden="true">
    <div className={h.orbit} /><SparkleIcon className={h.heroSpark} size={30} />
    <div className={h.floatingCard} data-card="creator"><div><MicrophoneIcon size={24} weight="duotone" /><span>Creator</span></div><strong>Record your first<br />gaming video.</strong><span className={h.floatingTag}>OBS · Video · Thumbnails</span><span className={h.floatingFooter}>Planned learning path</span></div>
    <div className={h.floatingCard} data-card="esports"><div><TrophyIcon size={24} weight="duotone" /><span>Esports</span></div><strong>Prepare for your<br />first tournament.</strong><span className={h.floatingTag}>Preparation · Teamwork</span><span className={h.floatingFooter}>Planned learning path</span></div>
    <div className={h.floatingCard} data-card="minecraft"><div><CubeIcon size={25} weight="duotone" /><span>Minecraft</span></div><strong>Set up a server.<br />Build with friends.</strong><span className={h.floatingTag}>Servers · Plugins · SMP</span><span className={h.floatingFooter}><BookOpenIcon size={15} />First-server outline preview</span></div>
    <span className={h.heroNote}>Minecraft, creating<br />and competitive play.</span>
  </div>;
}

export function GuidesHome() {
  return <div className={`${h.home} ${font.variable}`}>
    <header className={h.hero}>
      <div className={h.heroInner}><div className={h.heroCopy}>
        <span className={h.eyebrow}><BookOpenIcon size={17} aria-hidden="true" />The INFIRALS guide collection</span>
        <p className={h.heroKicker}>For your first server, video or tournament.</p>
        <h1>Find a guide<br />for your<br /><span>next project.</span></h1>
        <p>Browse the planned guides for Minecraft, gaming videos and esports. The first-server outline is ready to preview.</p>
        <div className={h.actions}><a className={h.primary} href="#guide-library">Browse guides <span><ArrowDownIcon size={18} aria-hidden="true" /></span></a><Link className={h.outline} href={root + "/guide"}>Preview an article <span><ArrowUpRightIcon size={18} aria-hidden="true" /></span></Link></div>
        <p className={h.heroDisclosure}>Development collection · guide briefs & outline previews</p>
      </div><HeroCards /></div>
    </header>

    <GuidesLibrary />

    <GuideRequestPreview />
    <section className={h.ending} aria-labelledby="guides-ending-title"><SparkleIcon size={26} aria-hidden="true" /><h2 id="guides-ending-title">Looking for<br />esports news?</h2><div className={h.actions}><Link className={h.outline} href={root + "/roundup"}>Preview the weekly roundup <span><ArrowUpRightIcon size={18} aria-hidden="true" /></span></Link></div></section>
  </div>;
}
