import { homeMetadata, homeStructuredData } from "@/lib/metadata";
export const metadata = homeMetadata;
import { KeywordText } from "@/components/keyword-text";
import Image from "next/image";
import Link from "next/link";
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
import { HomeLoader } from "@/components/home-loader";
import { CreatorWall } from "@/components/creator-wall";
const services = [
  { title: "MINECRAFT WORLDS.\nREAL CONNECTIONS.", name: "Minecraft Realms", body: "INFIRALS grew through Minecraft servers where players built towns, formed teams, and competed together. Explore the closed servers in our archive, the builds players left behind, and the community that continues beyond them.", href: "/realms", image: "minecraft" },
  { title: "YOUR TEAM.\nYOUR NEXT CHALLENGE.", name: "Esports", body: "We plan to develop INFIRALS teams across PC and mobile games. For now, players can meet through our community and discuss the games they compete in. Rosters, recruitment details, and competitions will be announced once confirmed.", href: "/esports", image: "esports" },
  { title: "MORE MOMENTS.\nMORE REASONS TO PLAY.", name: "Events & Giveaways", body: "Our event plans include game nights, creative challenges, and community celebrations. Each announced event or giveaway will include its dates, eligibility, and participation rules so people know what to expect before joining.", href: "#register", image: "events" },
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
  return <main id="main" className="dayos-home"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData).replace(/</g, "\\u003c") }} /><HomeLoader/><HomeMotion>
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
            ["PASSION.", "A favourite game often starts the conversation. INFIRALS gives players and creators a place to meet people with similar interests, exchange ideas, and spend time doing what they enjoy."],
            ["HUSTLE.", "Good work takes practice, patience, and a willingness to try again. We value the time spent learning a game, improving an edit, or finishing a build, as well as the final result."],
            ["EMPOWERED.", "People learn from one another. We want INFIRALS to help members share their knowledge, find collaborators, and get useful feedback on the games and projects they care about."],
          ].map(([title, body]) => <article className="home-reveal" key={title}><h3>{title}</h3><p><KeywordText>{body}</KeywordText></p></article>)}
        </div>
        <div className="home-manifesto">
          <RevealHeading>WE ARE BUILDING A WORLD WHERE YOUR PASSION BECOMES YOUR NEXT CHAPTER.</RevealHeading>
          <div className="manifesto-body home-reveal"><p><KeywordText>INFIRALS began with players meeting through Minecraft and staying in touch beyond the server.</KeywordText></p><p><KeywordText>That community now informs our plans for creators, esports, freelance services, and practical learning.</KeywordText></p><p><KeywordText>Our aim is to bring these interests together, with places to play, collaborate on projects, and learn from people with different skills.</KeywordText></p></div>
        </div>
        <div className="home-studio" id="xstudio">
          <div><RevealHeading>INTRODUCING XSTUDIO.</RevealHeading><div className="home-reveal studio-description"><p><KeywordText>A good project needs people who understand the brief.</KeywordText></p><p><KeywordText>xStudio is our planned marketplace for creative and technical services. It is intended to help creators and gaming communities find editors, designers, developers, and Minecraft builders for their projects.</KeywordText></p><p><KeywordText>The proposed services cover videos, channel branding, websites, and Minecraft servers. The platform is still planned; the final offering and launch details have yet to be announced.</KeywordText></p><Link href="/xstudios" className="home-button">Explore xStudio <Icon name="arrow" size={17}/></Link></div></div>
          <div className="studio-mockup home-reveal"><div className="reference-laptop"><div className="laptop-screen"><Image src="/assets/landing/mockups/xstudio-workspace.webp" alt="xStudio creative-services concept for editing, brand design, development and Minecraft builds" fill unoptimized sizes="(max-width: 800px) 90vw, 48vw"/><BrandLogo className="mockup-brand-logo" decorative/></div><div className="laptop-base"/></div></div>
        </div>
        <div className="home-skills" id="xskills"><RevealHeading>LEVEL UP YOUR POTENTIAL WITH XSKILLS.</RevealHeading><p className="home-lead home-reveal"><KeywordText>xSkills is our planned learning platform for editing, design, development, and freelancing. We want lessons to connect with practical projects, helping learners practise what they study and build work they can show. Courses and launch details are still to be confirmed.</KeywordText></p><Link href="/xskills" className="home-button skills-button">Discover xSkills <Icon name="arrow" size={17}/></Link>
          <HoverStack cards={[
            {tag:"LEARN",quote:"Build your foundation. Discover practical creative and digital skills, with learning paths coming to xSkills.",bg:"#d1ffca",href:"/xskills"},
            {tag:"APPLY",quote:"Turn knowledge into projects. Experiment, practise your craft, and build a portfolio you can share.",bg:"#fff100",href:"/xskills"},
            {tag:"SHARE",quote:"Create alongside others. Exchange ideas and find collaborators in the INFIRALS community.",bg:"#f77af1",href:"/creators"},
            {tag:"EARN",quote:"Prepare for your next opportunity. Grow your portfolio for future freelance and creative work.",bg:"#b98cff",href:"/xstudios"},
          ]}/>
        </div>
      </div>
    </section>
    <div className="white-chapter-stage" data-nav-tone="dark"><section className="home-white" data-nav-tone="white">
      <div className="home-container home-services" id="services"><RevealHeading>FIND YOUR PLACE IN OUR WORLD.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Explore our Minecraft history, plans for competitive teams, and ideas for community events. Each is part of how we want to bring players together across games.</KeywordText></p></div>
      <HomeCarousel items={services} variant="showcase" label="INFIRALS services"/>
      <div className="home-container home-creators" id="creators"><RevealHeading>OUR CREATORS. YOUR NEXT INSPIRATION.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Meet the creators connected with INFIRALS and discover their channels, games, and streams. We are developing a network where streamers, storytellers, and editors can exchange ideas and find people to collaborate with.</KeywordText></p><CreatorWall/></div>
    </section></div>
    <section className="home-realms" data-nav-tone="canvas" id="realms"><div className="home-container"><RevealHeading>SHARED WORLDS. UNFORGETTABLE STORIES.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Minecraft is where our community began. These archived servers record the builds, alliances, and friendships players made along the way. Browse the worlds that shaped INFIRALS; all servers shown here are closed.</KeywordText></p></div><div className="home-container realm-folder-grid">{realms.map(realm => <FolderCard key={realm.title} title={realm.title.toUpperCase()} subtitle={realm.body} cover={realm.image}/>)}</div></section>
    <ClosingCards/>
  </HomeMotion></main>;
}
