import { homeMetadata, homeStructuredData } from "@/lib/metadata";
export const metadata = homeMetadata;
import { KeywordText } from "@/components/keyword-text";
import Image from "next/image";
import Link from "next/link";
import { HomeLoader } from "@/components/home-loader";
import { HomeMotion } from "@/components/home-motion";
import { HeroVideo } from "@/components/hero-video";
import { HomeHeroCopy } from "@/components/home-hero-copy";
import { HeroGlow } from "@/components/hero-glow";
import { HomeCarousel } from "@/components/home-carousel";
import { ClosingCards } from "@/components/closing-cards";
import { FolderCard } from "@/components/ui/folder-card";
import { Icon } from "@/components/icon";
import { BrandLogo } from "@/components/brand-logo";
import HoverStack from "@/components/ui/hover-stack";
import { CreatorWall } from "@/components/creator-wall";
import { xSkillLaunchPath, xSkillUrl } from "@/content/site";
import { preload } from "react-dom";
const services = [
  { title: "MINECRAFT WORLDS.\nREAL CONNECTIONS.", name: "Minecraft Realms", body: "Players built towns, formed teams and competed on our Minecraft servers. Those servers are now closed. Visit the archive to see their builds and meet the community that stayed together after the worlds closed.", href: "/realms", image: "minecraft", linkLabel: "Explore Minecraft Realms" },
  { title: "YOUR TEAM.\nYOUR NEXT CHALLENGE.", name: "Esports", body: "We are planning INFIRALS teams for PC and mobile games. Join the community to meet other players and talk about the games you compete in. We will share rosters, recruitment details and competitions once confirmed.", href: "/esports", image: "esports", linkLabel: "Browse Esports" },
  { title: "MORE MOMENTS.\nMORE REASONS TO PLAY.", name: "Events & Giveaways", body: "We are planning game nights, creative challenges and community celebrations. When we announce an event or giveaway, we will share its dates, eligibility and participation rules so you can decide whether to join.", href: "#register", image: "events", linkLabel: "See registration options" },
];
const realms = [
  { title: "Spirals SMP", body: "Remember the bases, friendships, and PvP stories of Spirals MC. This Java and Bedrock world closed in May 2026.", href: "/realms", image: "spirals-plains" },
  { title: "Infirals SMP", body: "Our first public SMP, where players met, built bases, and explored together. The server is now closed.", href: "/realms", image: "infirals-spruce" },
  { title: "Half Heart SMP", body: "Four closed seasons of Lifesteal survival, alliances, and competition. Explore the Half Heart stories that shaped our community.", href: "/realms", image: "half-heart-nether" },
  { title: "Winzestiers SMP", body: "Winzestiers was an early survival world in our community history. It is now archived and is no longer active.", href: "/realms", image: "winzestiers-end" },
];
function RevealHeading({ children }: { children: string }) {
  return <h2 className="home-display scroll-heading" aria-label={children}>{children.split(" ").map((word, index) => <span aria-hidden="true" key={index}>{word} </span>)}</h2>;
}
export default function HomePage() {
  preload("/assets/landing/teddy-sequence/light/000-small.webp", { as: "image", fetchPriority: "high", media: "(max-width: 600px)" });
  preload("/assets/landing/teddy-sequence/light/poster.webp", { as: "image", fetchPriority: "high", media: "(width > 600px)" });
  return <main id="main" className="dayos-home"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData).replace(/</g, "\\u003c") }} /><HomeLoader /><HomeMotion>
    <section className="home-hero" data-nav-tone="canvas">
      <HeroGlow />
      <div className="home-container hero-composition">
        <HomeHeroCopy />
        <HeroVideo />
      </div>
    </section>
    <section className="home-black" data-nav-tone="dark" id="vision">
      <div className="home-container">
        <div className="home-principles">
          {[
            ["PASSION.", "A favourite game is a good way to start a conversation. At INFIRALS, players and creators can meet others who share their interests, exchange ideas and spend time doing what they enjoy."],
            ["HUSTLE.", "Learning a game or finishing an edit takes time, patience and practice. We value the attempts and revisions that go into a build as much as the finished work."],
            ["EMPOWERED.", "Ask for feedback, share something you have learned, or find someone to work with. We want members to help each other with the games and projects they care about."],
          ].map(([title, body]) => <article className="home-reveal" key={title}><h2>{title}</h2><p><KeywordText>{body}</KeywordText></p></article>)}
        </div>
        <div className="home-manifesto">
          <RevealHeading>A COMMUNITY THAT STARTED IN MINECRAFT AND KEPT GROWING.</RevealHeading>
          <div className="manifesto-body home-reveal"><p><KeywordText>INFIRALS began with players meeting through Minecraft and staying in touch beyond the server.</KeywordText></p><p><KeywordText>We are building on those friendships with plans for a creator network, esports teams and freelance services. Students can already find free study notes on xSkill.</KeywordText></p><p><KeywordText>We want members to have people to play with, work on projects with and learn from, even as their interests take them to different games or skills.</KeywordText></p></div>
        </div>
        <div className="home-studio" id="xstudio">
          <div><RevealHeading>INTRODUCING XSTUDIO.</RevealHeading><div className="home-reveal studio-description"><p><KeywordText>Have a project in mind and need someone to help?</KeywordText></p><p><KeywordText>We are planning xStudio to help creators and gaming communities find freelance editors, designers, developers and Minecraft builders for their projects.</KeywordText></p><p><KeywordText>Proposed services include videos, channel branding, websites and Minecraft servers. The marketplace is still in planning. We have yet to confirm the final services or launch details.</KeywordText></p><Link href="/xstudios" className="home-button">Explore xStudio <Icon name="arrow" size={17}/></Link></div></div>
          <div className="studio-mockup home-reveal"><div className="reference-laptop"><div className="laptop-screen"><Image src="/assets/landing/mockups/xstudio-workspace.webp" alt="xStudio creative-services concept for editing, brand design, development and Minecraft builds" fill sizes="(max-width: 600px) 70vw, (max-width: 1000px) 45vw, 48vw"/><BrandLogo className="mockup-brand-logo" decorative/></div><div className="laptop-base"/></div></div>
        </div>
        <div className="home-skills" id="xskills"><RevealHeading>LEARN SOMETHING YOU CAN PUT TO WORK.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Read free CBSE and programming notes on xSkill. Pick an NCERT chapter or try a short program in your own editor. You can read without signing in.</KeywordText></p><Link href={xSkillLaunchPath} className="home-button skills-button">Discover xSkill <Icon name="arrow" size={17}/></Link>
          <HoverStack cards={[
            {tag:"LEARN",quote:"Find chapter notes for CBSE Classes 8, 11 and 12, plus beginner programming guides.",bg:"#d1ffca",href:new URL("notes", xSkillUrl).href},
            {tag:"APPLY",quote:"Try what you learn in a project. Practise your skills and build a portfolio you can share.",bg:"#fff100",href:new URL("notes?category=beginner", xSkillUrl).href},
            {tag:"SHARE",quote:"Share ideas with the INFIRALS community and meet people to create with.",bg:"#f77af1",href:"/creators"},
            {tag:"EARN",quote:"Build a portfolio to help you prepare for future freelance and creative work.",bg:"#b98cff",href:"/xstudios"},
          ]}/>
        </div>
      </div>
    </section>
    <div className="white-chapter-stage" data-nav-tone="dark"><section className="home-white" data-nav-tone="white">
      <div className="home-container home-services" id="services"><RevealHeading>FIND YOUR PLACE IN OUR WORLD.</RevealHeading><p className="home-lead home-reveal"><KeywordText>See where we started in Minecraft and what we are planning next, from competitive teams to community events across games.</KeywordText></p></div>
      <HomeCarousel items={services} variant="showcase" label="INFIRALS services"/>
      <div className="home-container home-creators" id="creators"><RevealHeading>MEET THE PEOPLE BEHIND THE CHANNELS.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Find a channel to watch or a creator to work with. Explore the games and streams of creators connected with INFIRALS as we develop a network where streamers, storytellers and editors can share ideas and collaborate.</KeywordText></p><CreatorWall/></div>
    </section></div>
    <section className="home-realms" data-nav-tone="canvas" id="realms"><div className="home-container"><RevealHeading>SHARED WORLDS. UNFORGETTABLE STORIES.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Our community began in Minecraft. Browse the builds players made, the teams they formed and the friendships they kept. All servers shown here are closed, with their worlds remembered in the archive.</KeywordText></p></div><div className="home-container realm-folder-grid">{realms.map(realm => <FolderCard key={realm.title} title={realm.title.toUpperCase()} subtitle={realm.body} cover={realm.image}/>)}</div></section>
    <ClosingCards/>
  </HomeMotion></main>;
}
