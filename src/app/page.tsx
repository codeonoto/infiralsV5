import { pageMetadata } from "@/lib/metadata";
export const metadata = { ...pageMetadata("Where Play Meets Possibility", "A connected ecosystem for gamers, creators, competitors, digital talent, and learners. Explore INFIRALS and join our community.", "/"), title: { absolute: "Where Play Meets Possibility | INFIRALS" } };
import { KeywordText } from "@/components/keyword-text";
import Image from "next/image";
import Link from "next/link";
import { HomeMotion } from "@/components/home-motion";
import { HeroVideo } from "@/components/hero-video";
import { HomeCarousel } from "@/components/home-carousel";
import { ClosingCards } from "@/components/closing-cards";
import { FolderCard } from "@/components/ui/folder-card";
import { Icon } from "@/components/icon";
import { BrandLogo } from "@/components/brand-logo";
import HoverStack from "@/components/ui/hover-stack";
import { HomeLoader } from "@/components/home-loader";
import { CreatorWall } from "@/components/creator-wall";
const services = [
  { title: "MINECRAFT WORLDS.\nREAL CONNECTIONS.", name: "Minecraft Realms", body: "A shared world is only the beginning. Our Minecraft roots bring together players who build, explore, compete, and turn everyday sessions into stories worth remembering. Discover the servers that shaped INFIRALS and the community carrying that spirit forward.", href: "/realms", image: "minecraft" },
  { title: "YOUR TEAM.\nYOUR NEXT CHALLENGE.", name: "Esports", body: "Competition gives ambition a direction. We are developing a space for PC and mobile players to find teammates, practise together, and grow through shared experience. Team announcements, opportunities, and competitions will be published as they are confirmed.", href: "/esports", image: "esports" },
  { title: "MORE MOMENTS.\nMORE REASONS TO PLAY.", name: "Events & Giveaways", body: "Community is built by showing up together. Our vision for events brings game nights, creative challenges, and community celebrations into the same space. Upcoming giveaways will always include clear dates, eligibility, and participation rules when announced.", href: "#register", image: "events" },
];
const realms = [
  { title: "Spirals SMP", body: "Remember the bases, friendships, and PvP stories of Spirals MC. This Java and Bedrock world closed in May 2026.", href: "/realms", image: "spirals-plains" },
  { title: "Infirals SMP", body: "Our first public SMP brought players together to build, explore, and grow. A closed world, remembered through its community.", href: "/realms", image: "infirals-spruce" },
  { title: "Half Heart SMP", body: "Four closed seasons of Lifesteal survival, alliances, and competition. Explore the Half Heart stories that shaped our community.", href: "/realms", image: "half-heart-nether" },
  { title: "Winzestiers SMP", body: "Explore the early survival world behind our community story. Winzestiers is part of our archive, rather than an active server.", href: "/realms", image: "winzestiers-end" },
];
function RevealHeading({ children }: { children: string }) {
  return <h2 className="home-display scroll-heading" aria-label={children}>{children.split(" ").map((word, index) => <span aria-hidden="true" key={index}>{word} </span>)}</h2>;
}
export default function HomePage() {
  return <main id="main" className="dayos-home"><HomeLoader/><HomeMotion>
    <section className="home-hero" data-nav-tone="canvas">
      <div className="home-container hero-composition">
        <h1 className="home-hero-title">{["BORN TO PLAY.", "DRIVEN TO", "CREATE. BUILT", "TO BELONG."].map(line => <span className="home-title-line" key={line}><span>{line}</span></span>)}</h1>
        <HeroVideo />
      </div>
    </section>
    <section className="home-black" data-nav-tone="dark" id="vision">
      <div className="home-container">
        <div className="home-principles">
          {[
            ["PASSION.", "It begins with the thing you love. A game, a story, a creative idea. INFIRALS brings people together around that spark and gives it room to become something bigger than a solo session."],
            ["HUSTLE.", "Progress comes from showing up. Practising your craft, building with others, learning from the next attempt. We value the effort behind the highlight as much as the highlight itself."],
            ["EMPOWERED.", "The right community makes more possible. Our direction connects play, creativity, and learning so you can find collaborators, develop your abilities, and take your next step with people beside you."],
          ].map(([title, body]) => <article className="home-reveal" key={title}><h3>{title}</h3><p><KeywordText>{body}</KeywordText></p></article>)}
        </div>
        <div className="home-manifesto">
          <RevealHeading>WE ARE BUILDING A WORLD WHERE YOUR PASSION BECOMES YOUR NEXT CHAPTER.</RevealHeading>
          <div className="manifesto-body home-reveal"><p><KeywordText>Gaming gave us a place to meet. Community gave us a reason to stay.</KeywordText></p><p><KeywordText>Today, INFIRALS is growing around the people behind the screen: players who build worlds, creators who tell stories, and talent ready to turn curiosity into a craft.</KeywordText></p><p><KeywordText>Our vision connects those paths. Play together. Make something meaningful. Learn something useful. Find the people who help you move forward.</KeywordText></p></div>
        </div>
        <div className="home-studio" id="xstudio">
          <div><RevealHeading>INTRODUCING XSTUDIO.</RevealHeading><div className="home-reveal studio-description"><p><KeywordText>Creative ambition deserves the right people behind it.</KeywordText></p><p><KeywordText>xStudio is our planned creative-services platform for creators, gaming communities, and digital projects. The vision brings editors, designers, developers, and Minecraft builders into one place, making it easier to turn a brief into work that feels like you.</KeywordText></p><p><KeywordText>From a channel identity to a video, website, or server experience, we want to connect ideas with the talent to make them real. This is a future platform; services and launch details will be shared when ready.</KeywordText></p><Link href="/xstudios" className="home-button">Explore xStudio <Icon name="arrow" size={17}/></Link></div></div>
          <div className="studio-mockup home-reveal"><div className="reference-laptop"><div className="laptop-screen"><Image src="/assets/landing/mockups/xstudio-workspace.webp" alt="xStudio creative-services concept for editing, brand design, development and Minecraft builds" fill unoptimized sizes="(max-width: 800px) 90vw, 48vw"/><BrandLogo className="mockup-brand-logo" decorative/></div><div className="laptop-base"/></div></div>
        </div>
        <div className="home-skills" id="xskills"><RevealHeading>LEVEL UP YOUR POTENTIAL WITH XSKILLS.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Your next chapter starts with something you can learn. xSkills is our planned learning platform for creative and digital skills, connecting practical knowledge with hands-on work. Explore the direction for editing, design, development, and freelancing, then build the confidence to put your craft to use.</KeywordText></p><Link href="/xskills" className="home-button skills-button">Discover xSkills <Icon name="arrow" size={17}/></Link>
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
      <div className="home-container home-services" id="services"><RevealHeading>FIND YOUR PLACE IN OUR WORLD.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Different ways to play. More reasons to connect. Explore the experiences at the heart of INFIRALS, from Minecraft communities to competitive ambition and the moments that bring everyone together.</KeywordText></p></div>
      <HomeCarousel items={services} variant="showcase" label="INFIRALS services"/>
      <div className="home-container home-creators" id="creators"><RevealHeading>OUR CREATORS. YOUR NEXT INSPIRATION.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Great communities have voices of their own. We are building a creator network for the streamers, storytellers, editors, and gaming personalities who bring those voices to life. Discover fresh perspectives, shared projects, and the people helping shape our culture. Meet the creators bringing their own games, ideas, and energy to INFIRALS.</KeywordText></p><CreatorWall/></div>
    </section></div>
    <section className="home-realms" data-nav-tone="canvas" id="realms"><div className="home-container"><RevealHeading>SHARED WORLDS. UNFORGETTABLE STORIES.</RevealHeading><p className="home-lead home-reveal"><KeywordText>Our roots live in Minecraft. Every SMP is a chapter in a bigger community story, shaped by the people who explored, built, and played together. Browse the worlds behind INFIRALS, revisit familiar names, and discover what belongs in the next chapter. These cards are a world collection, not an announcement that every server is currently open.</KeywordText></p></div><div className="home-container realm-folder-grid">{realms.map(realm => <FolderCard key={realm.title} title={realm.title.toUpperCase()} subtitle={realm.body} cover={realm.image}/>)}</div></section>
    <ClosingCards/>
  </HomeMotion></main>;
}
