import type { Metadata } from "next";
import Image from "next/image";
import { CommunityCredits } from "@/components/realms/community-credits";
import { ArrowDownRightIcon, ArrowUpRightIcon, HeartIcon, SwordIcon, ShieldIcon, UsersIcon, HouseLineIcon, TreasureChestIcon } from "@phosphor-icons/react/dist/ssr";
import { discordUrl } from "@/content/site";
import { realmsArchive } from "@/content/realms";


import { RealmsJourney } from "@/components/realms/realms-journey";
import { SpiralsArchive } from "@/components/realms/spirals-archive";
import { SpiralsVideos } from "@/components/realms/spirals-videos";
import { RealmsMarquee } from "@/components/realms/community-messages";
import { RealmsMotion } from "@/components/realms/realms-motion";
import { RealmsFooter } from "@/components/realms/realms-footer";
import { realmsFontClasses } from "./fonts";
import "./realms.css";
import "./page-refinements.css";

export const metadata: Metadata = {
  title: "Realms — Our Minecraft story",
  alternates: { canonical: "/realms" },
  description: "Explore the INFIRALS Minecraft story, from the community today to Spirals MC, four Half Heart seasons, INFIRALS SMP and Winzestiers.",
  openGraph: { url: "/realms", type: "website", siteName: "INFIRALS", title: "The Realms Chronicle | INFIRALS", description: "The worlds we built. The people who made them matter.", images: [{ url: "/assets/realms/osaka-editorial.webp", width: 1672, height: 941, alt: "Editorial illustration based on Osaka from the Spirals MC archive" }] },
  twitter: { card: "summary_large_image", images: ["/assets/realms/osaka-editorial.webp"] },
};
const totalPlayers: Record<number, number> = { 1: 443, 2: 800, 3: 1227, 4: 1674 };
const heartStories = [
  { title: "Every heart mattered", text: "A Lifesteal world made every fight a decision. Defeating an opponent could mean taking their hearts.", icon: HeartIcon },
  { title: "Learning the fight", text: "The first season brought new friends and early PvP lessons. Risk, timing and movement became part of everyday survival.", icon: SwordIcon },
  { title: "People before pixels", text: "Teammates gave the world its character. The friendships continued after the seasons ended.", icon: UsersIcon },
  { title: "Defend your team", text: "Team fights and shifting alliances shaped the later chapters. Protecting your teammates mattered as much as winning.", icon: ShieldIcon },
  { title: "Raid. Retreat. Rebuild.", text: "Base raids raised the stakes. Some days meant holding your ground; others meant rebuilding for the next encounter.", icon: HouseLineIcon },
  { title: "Four seasons of survival", text: "Loot wars and final-season alliances closed a story that began with twenty players and grew across four seasons.", icon: TreasureChestIcon },
];

function CommunityLink() {
  return <a href={discordUrl} target="_blank" rel="noopener noreferrer" className="realms-text-link">Join the community <ArrowUpRightIcon size={20} aria-hidden="true" /></a>;
}

export default function RealmsPage() {
  return <main id="main" className={`realms-page realms-refined-page ${realmsFontClasses}`}><RealmsMotion>
    <section className="realms-front" aria-label="The community today">
      <article className="realms-front-community"><p className="realms-small-label">From 2021 to today</p><h2>OUR<br />JOURNEY.</h2><p>From Winzestiers to INFIRALS. The worlds changed; the friendships kept the story moving.</p><a href="#journey" className="realms-text-link">Follow the timeline <ArrowDownRightIcon size={20} aria-hidden="true" /></a></article>
      <div className="realms-front-title"><h2>TOP<br />BUILDS!</h2><p>One block.<br />Nine big ideas.<br />Made by our players.</p><a href="#spirals-builds" className="realms-text-link">Explore the builds <ArrowDownRightIcon size={20} aria-hidden="true" /></a></div>
      <a className="realms-front-feature" href="#spirals"><div className="realms-image-frame"><Image src="/assets/realms/osaka-feature.avif" alt="Print-style illustration of Osaka’s Minecraft windmill and terraced landscape" width={900} height={367} unoptimized loading="eager" fetchPriority="high" /></div><h3>SPIRALS MC <span className="realms-stamp">ARCHIVE</span></h3><p>Our most recent server chapter.<br />July 2025 – May 2026.</p></a>
    </section>
    <h1 className="realms-banner">REALMS</h1>
    <section className="realms-lead blueprint-lead" id="spirals" aria-labelledby="spirals-title" data-realms-reveal>
      <article className="realms-lead-story">
        <figure><div className="realms-image-frame"><Image src="/assets/realms/osaka-editorial.webp" alt="Osaka Minecraft builds interpreted as a vintage ink illustration" width={1672} height={941} sizes="(max-width:767px) 100vw, 70vw" /></div><figcaption><span aria-hidden="true" />OSAKA / THE WORLD WE BUILT</figcaption></figure>
        <div className="realms-story-byline"><span>{realmsArchive.spirals.period}</span><span className="realms-stamp">CLOSED / LEGACY</span></div>
        <h2 id="spirals-title">SPIRALS<br />MC.</h2>
        <div className="spirals-description-column"><p className="realms-lead-description">{realmsArchive.spirals.description}</p><p><span data-realms-mark="highlight">Kingdoms and modern cities</span> grew from the players&apos; ideas. Villager trading, player shops, arena battles and <span data-realms-mark="underline">build competitions</span> connected builders, fighters and friends.</p><div className="realms-story-details">{realmsArchive.spirals.details.map(detail => <span key={detail}>{detail}</span>)}</div><p className="realms-historical-ip">Historical address: {realmsArchive.spirals.historicalIp}. The server is closed.</p></div>
      </article>
      <aside className="blueprint-lead-sidebar"><a href="#spirals-results" className="journey-jump"><h2>BUILD<br />EVENTS.</h2><p>Bharat Mata and the Republic Day competition.<br />Meet the winners.</p><span aria-hidden="true">↙</span></a><div className="sidebar-thanks"><h3>THANK YOU.</h3><p>To the people who made these worlds home.</p><CommunityCredits /></div></aside>
    </section>
    <SpiralsVideos />
    <RealmsMarquee />
    <SpiralsArchive />
    <section className="realms-halfheart" id="half-heart" aria-labelledby="halfheart-title" data-realms-reveal>
      <div className="realms-halfheart-heading"><h2 id="halfheart-title">HALF<br /><span>HEART.</span></h2><div><span className="realms-stamp">CLOSED / LEGACY</span><p><span data-realms-mark="underline">Four seasons of Lifesteal.</span> Taking down an opponent could mean taking their hearts. Competition became part of our <span data-realms-mark="highlight">shared Minecraft story.</span></p></div></div>
      <div className="realms-season-strip" aria-label="Half Heart seasons, latest to earliest">{realmsArchive.seasons.map(season => <article key={season}><div><span>Season</span><HeartIcon size={24} weight={season === 1 ? "regular" : "fill"} aria-hidden="true" /></div><h3>{season}</h3><p>Half Heart SMP</p><dl className="season-stats"><div><dt>Starting players{<small>Estimate</small>}</dt><dd>{20 + (season - 1) * 15}</dd></div><div><dt>Average online{<small>Estimate</small>}</dt><dd>{7 + (season - 1) * 15}–{8 + (season - 1) * 15}</dd></div><div><dt>Total players</dt><dd>{totalPlayers[season]}</dd></div></dl></article>)}</div>
      <div className="halfheart-columns">{[heartStories.slice(0, 3), heartStories.slice(3)].map((stories, index) => <dl key={index} className="kingdom-points">{stories.map(({ title, text, icon: Icon }) => <div key={title}><dt><Icon size={25} aria-hidden="true" /><span>{title}</span></dt><dd>{text}</dd></div>)}</dl>)}</div>
    </section>
    <RealmsJourney />
    <div className="realms-ending"><section className="realms-closing" aria-labelledby="closing-title"><p>New Minecraft experiences are part of our plans.<br />Be part of the community behind <span data-realms-mark="underline">the next chapter.</span></p><h2 id="closing-title">YOUR NEXT<br />STORY?</h2><CommunityLink /></section><RealmsFooter /></div>
  </RealmsMotion></main>;
}
