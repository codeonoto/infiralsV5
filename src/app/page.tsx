import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, BookOpenIcon, CubeIcon, NewspaperIcon, TrophyIcon, UsersThreeIcon } from "@phosphor-icons/react/dist/ssr";
import { preload } from "react-dom";

import { ClosingCards } from "@/components/closing-cards";
import { CreatorWall } from "@/components/creator-wall";
import { HeroGlow } from "@/components/hero-glow";
import { HeroVideo } from "@/components/hero-video";
import { HomeCarousel } from "@/components/home-carousel";
import { HomeHeroCopy } from "@/components/home-hero-copy";
import { HomeMotion } from "@/components/home-motion";
import { xSkillLaunchPath, xSkillUrl } from "@/content/site";
import { homeMetadata, homeStructuredData } from "@/lib/metadata";
import { serializeSchema } from "@/lib/seo";

import styles from "./home-refresh.module.css";

export const metadata = homeMetadata;

const destinations = [
  { name: "Minecraft Guides", href: "/guides/minecraft", icon: BookOpenIcon },
  { name: "Esports", href: "/esports", icon: TrophyIcon },
  { name: "Realms", href: "/realms", icon: CubeIcon },
  { name: "Gaming News", href: "/news", icon: NewspaperIcon },
  { name: "Creators", href: "/creators", icon: UsersThreeIcon },
];

const principles = [
  { title: "Passion", text: "A favourite game gives you a reason to meet. Share a build, compare strategies or find someone for the next match." },
  { title: "Hustle", text: "A better edit, build or match takes practice. Show what you tried and learn from someone working on the same thing." },
  { title: "Empowered", text: "Ask for feedback, share what you know and meet people who want to make something together." },
];

const services = [
  {
    title: "Minecraft worlds.\nReal connections.",
    name: "Minecraft Realms",
    body: "See the towns, arenas and builds players left behind on our closed Minecraft servers.",
    href: "/realms",
    linkLabel: "Explore Minecraft Realms",
    image: "minecraft",
  },
  {
    title: "Schedules.\nStandings. Results.",
    name: "Esports",
    body: "Follow tournaments and check match results. INFIRALS competitive teams are still in planning.",
    href: "/esports",
    linkLabel: "Browse esports coverage",
    image: "esports",
  },
  {
    title: "Make time\nto play together.",
    name: "Events & Giveaways",
    body: "We are planning game nights, creative challenges and community celebrations. Dates, rules and eligibility will be shared when events are announced.",
    href: "#register",
    linkLabel: "See registration options",
    image: "events",
  },
];

const realms = [
  { title: "Spirals MC", href: "/realms#spirals", image: "/assets/realms/archive/osaka.webp", text: "Kingdoms, player shops and PvP. Closed May 2026." },
  { title: "Half Heart SMP", href: "/realms#half-heart", image: "/assets/landing/gaming/half-heart-nether.webp", text: "Four seasons of Lifesteal survival." },
  { title: "INFIRALS SMP", href: "/realms#journey", image: "/assets/landing/gaming/infirals-spruce.webp", text: "Our first public survival server." },
  { title: "Winzestiers SMP", href: "/realms#journey", image: "/assets/landing/gaming/winzestiers-end.webp", text: "An early world in our Minecraft history." },
];

const results = [
  { label: "BMPS 2026 results", href: "/esports/bgmi/events/bmps-2026" },
  { label: "BGIS 2026 results", href: "/esports/bgmi/events/bgis-2026" },
];

function FeatureLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={styles.textLink} prefetch={false}>
      {children} <ArrowUpRightIcon aria-hidden="true" size={18} />
    </Link>
  );
}

export default function HomePage() {
  preload("/assets/landing/teddy-sequence/light/000-small.webp", { as: "image", fetchPriority: "high", media: "(max-width: 600px)" });
  preload("/assets/landing/teddy-sequence/light/poster.webp", { as: "image", fetchPriority: "high", media: "(width > 600px)" });

  return (
    <main id="main" className={"dayos-home " + styles.home}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(homeStructuredData) }} />
      <section className="home-hero" data-nav-tone="canvas">
        <HeroGlow />
        <div className="home-container hero-composition">
          <HomeHeroCopy />
          <HeroVideo />
        </div>
      </section>

      <HomeMotion>
        <section className={styles.discovery} data-nav-tone="canvas" aria-labelledby="home-explore-title">
          <div className="home-container">
            <h2 id="home-explore-title" className={styles.discoveryTitle}>Explore INFIRALS</h2>
            <nav aria-labelledby="home-explore-title" className={styles.destinations}>
              {destinations.map(({ name, href, icon: DestinationIcon }) => (
                <Link key={href} href={href} prefetch={false} className={styles.destination}>
                  <DestinationIcon aria-hidden="true" size={23} />
                  <span>{name}</span>
                  <ArrowUpRightIcon aria-hidden="true" size={17} />
                </Link>
              ))}
            </nav>

            <div className={styles.features}>
              <article className={styles.minecraftFeature}>
                <div className={styles.minecraftArt} aria-hidden="true">
                  <Image src="/assets/realms/archive/stone-dragon.webp" alt="" fill sizes="(max-width: 800px) 95vw, 58vw" />
                </div>
                <div className={styles.featureCopy}>
                  <h3>Minecraft server guides</h3>
                  <p>Set up a Java SMP, configure Paper plugins and keep backups you can restore.</p>
                  <FeatureLink href="/guides/minecraft/java-smp-server-setup">Set up a Java SMP</FeatureLink>
                </div>
              </article>
              <article className={styles.esportsFeature}>
                <div className={styles.featureCopy}>
                  <h3>BGMI results</h3>
                  <p>See final standings and match scorecards from completed tournaments.</p>
                  <ul className={styles.resultLinks}>
                    {results.map(({ label, href }) => (
                      <li key={href}><FeatureLink href={href}>{label}</FeatureLink></li>
                    ))}
                  </ul>
                  <FeatureLink href="/esports/bgmi/events">Browse all BGMI past events</FeatureLink>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="vision" className={styles.community} data-nav-tone="dark" aria-labelledby="home-vision-title">
          <div className="home-container">
            <div className={styles.principles}>
              {principles.map(({ title, text }) => (
                <article key={title}><h2>{title}</h2><p>{text}</p></article>
              ))}
            </div>
            <div className={styles.vision}>
              <h2 id="home-vision-title" className={styles.display} data-home-reveal>It started in Minecraft.</h2>
              <div>
                <p>INFIRALS began with players who stayed friends after logging off. Today you can revisit their worlds, follow esports and meet the people making gaming videos and streams.</p>
                <FeatureLink href="/about">Read the INFIRALS story</FeatureLink>
              </div>
            </div>
          </div>
        </section>

        <div className={styles.projects} data-nav-tone="canvas">
          <div className={"home-container " + styles.projectGrid}>
            <section id="xstudio" className={styles.project} aria-labelledby="home-studio-title">
              <div className={styles.projectImage}>
                <Image src="/assets/landing/mockups/xstudio-workspace.webp" alt="xStudio workspace concept" fill sizes="(max-width: 800px) 95vw, 48vw" />
              </div>
              <div className={styles.projectCopy}>
                <h2 id="home-studio-title">xStudio</h2>
                <p>A planned marketplace for editing, design, development and Minecraft builds. Services and a launch date are still to be confirmed.</p>
                <FeatureLink href="/xstudios">Explore the xStudio plans</FeatureLink>
              </div>
            </section>
            <section id="xskills" className={styles.project} aria-labelledby="home-skill-title">
              <div className={styles.projectImage}>
                <Image src="/assets/xskill-launch/cbse-library.webp" alt="CBSE chapter notes in the xSkill library" fill sizes="(max-width: 800px) 95vw, 48vw" />
              </div>
              <div className={styles.projectCopy}>
                <h2 id="home-skill-title">xSkill</h2>
                <p>Read free CBSE and computer science notes, try a mock test or find an official past paper.</p>
                <div className={styles.projectLinks}>
                  <FeatureLink href={new URL("notes", xSkillUrl).href}>Learn with notes</FeatureLink>
                  <FeatureLink href={new URL("notes?category=beginner", xSkillUrl).href}>Apply with programming guides</FeatureLink>
                  <FeatureLink href="/xstudios">Explore future freelance work</FeatureLink>
                </div>
                <FeatureLink href={xSkillLaunchPath}>Discover xSkill</FeatureLink>
              </div>
            </section>
          </div>
        </div>

        <section id="services" className={styles.services} data-nav-tone="white" aria-labelledby="home-services-title">
          <div className={"home-container " + styles.sectionHeader}>
            <h2 id="home-services-title" className={styles.display} data-home-reveal>Find your place.</h2>
          </div>
          <HomeCarousel items={services} variant="showcase" label="Explore INFIRALS community projects" />
        </section>

        <section id="creators" className={styles.creators} data-nav-tone="white" aria-labelledby="home-creators-title">
          <div className="home-container">
            <div className={styles.sectionHeader}>
              <h2 id="home-creators-title" className={styles.display} data-home-reveal>Behind the channels.</h2>
              <FeatureLink href="/creators">Meet the INFIRALS creators</FeatureLink>
            </div>
            <CreatorWall />
          </div>
        </section>

        <section id="realms" className={styles.realms} data-nav-tone="canvas" aria-labelledby="home-realms-title">
          <div className="home-container">
            <div className={styles.sectionHeader}>
              <div>
                <h2 id="home-realms-title" className={styles.display} data-home-reveal>Minecraft worlds archive.</h2>
                <p>These servers are closed. Explore what their players made and how each world began.</p>
              </div>
              <FeatureLink href="/realms">Explore the full Realms archive</FeatureLink>
            </div>
            <div className={styles.realmGrid}>
              {realms.map(({ title, href, image, text }) => (
                <Link href={href} key={title} prefetch={false} className={styles.realm}>
                  <div className={styles.realmImage}>
                    <Image src={image} alt="" fill sizes="(max-width: 600px) 45vw, (max-width: 950px) 32vw, 22vw" />
                  </div>
                  <h3>{title}<ArrowUpRightIcon aria-hidden="true" size={20} /></h3>
                  <p>{text}</p>
                </Link>
              ))}
              <Link href="/realms#journey" className={styles.archiveLink} prefetch={false}>
                <CubeIcon aria-hidden="true" size={30} />
                <h3>Every world in one timeline</h3>
                <ArrowUpRightIcon aria-hidden="true" size={20} />
              </Link>
            </div>
          </div>
        </section>
        <ClosingCards />
      </HomeMotion>
    </main>
  );
}
