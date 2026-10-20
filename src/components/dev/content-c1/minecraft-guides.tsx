import Image from "next/image";
import Link from "next/link";
import { Nunito_Sans } from "next/font/google";
import { ArrowLeftIcon, ArrowUpRightIcon, CubeIcon, PuzzlePieceIcon } from "@phosphor-icons/react/dist/ssr";
import { guideHomeBriefs } from "./guide-home-briefs";
import h from "./guides-home.module.css";
import m from "./minecraft-guides.module.css";

const font = Nunito_Sans({ subsets: ["latin"], variable: "--guides-font", display: "swap" });
const root = "/dev/content-c1";
const server = guideHomeBriefs.find(brief => brief.id === "java-smp")!;
const plugins = guideHomeBriefs.find(brief => brief.id === "paper-plugins")!;

export function MinecraftGuides() {
  return <div className={`${h.home} ${m.topicPage} ${font.variable}`}>
    <header className={m.header}><div className={h.sectionInner}>
      <Link className={m.back} href={root + "/guides"}><ArrowLeftIcon size={17} aria-hidden="true" />All guides</Link>
      <div className={m.headingRow}>
        <div><a className={m.topicPill} href="#minecraft-guides"><CubeIcon size={17} aria-hidden="true" />Minecraft / Java Edition</a><h1>Minecraft server guides.</h1><p>See the first-server outline and the planned follow-up on Paper plugins.</p></div>
        <span className={m.collectionCount}><strong>02</strong><span>planned<br />guide briefs</span></span>
      </div>
    </div></header>

    <section id="minecraft-guides" className={m.collection} aria-label="Minecraft guide briefs"><div className={`${h.sectionInner} ${m.guideLayout}`}>
      <article className={m.startGuide} aria-labelledby="minecraft-start-title">
        <div className={m.cardHeading}><span><i aria-hidden="true" />Start here</span><span>Outline preview</span></div>
        <Link className={m.artwork} href={root + "/guide"} aria-label={`Preview outline: ${server.title}`} tabIndex={-1}>
          <picture><source media="(max-width:600px)" srcSet={root + "/artwork/hero-mobile"} /><Image src={root + "/artwork/hero-desktop"} width={1920} height={720} sizes="(max-width:900px) 90vw, 62vw" alt="" unoptimized loading="eager" /></picture>
        </Link>
        <div className={m.startCopy}><span className={m.label}>Server setup</span><h2 id="minecraft-start-title">{server.title}</h2><p>{server.summary}</p>
          <ul className={m.scope} aria-label="Planned guide coverage"><li>Hosting &amp; versions</li><li>Joining your world</li><li>Backups &amp; restore checks</li></ul>
          <div className={m.startActions}><Link className={h.primary} href={root + "/guide"}>Preview the guide <span><ArrowUpRightIcon size={18} aria-hidden="true" /></span></Link><small>Outline only. Testing not performed.</small></div>
        </div>
      </article>

      <article className={m.nextGuide} aria-labelledby="minecraft-plugin-title">
        <div className={m.nextHeading}><span>Next guide</span><span>Planned</span></div>
        <div className={m.pluginArt} aria-hidden="true"><span><PuzzlePieceIcon size={49} weight="duotone" /></span><i><CubeIcon size={25} weight="duotone" /></i><small>Paper plugins</small></div>
        <div className={m.nextCopy}><span className={m.label}>Plugins &amp; permissions</span><h2 id="minecraft-plugin-title">{plugins.title}</h2><p>{plugins.summary}</p><span className={m.unwritten}>Article not written</span></div>
      </article>
    </div></section>
  </div>;
}
