import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MotionStory } from "@/components/motion-story";
import { Icon } from "@/components/icon";
import { discordUrl, legacy, pageContent, pillars } from "@/content/site";

export function generateStaticParams() { return pillars.map(({ slug }) => ({ section: slug })); }
export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const pillar = pillars.find(item => item.slug === section);
  return { title: pillar?.name, description: pillar?.description };
}
export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const pillar = pillars.find(item => item.slug === section);
  if (!pillar) notFound();
  const artwork = { realms: "realms", creators: "creator", esports: "arena", xstudios: "creator", xskills: "skills", store: "merch" }[pillar.slug];
  const content = section in pageContent ? pageContent[section as keyof typeof pageContent] : null;
  const title = content?.title ?? (section === "realms" ? "Worlds we built.\nStories we share." : "A new way\nto belong.");
  return <main id="main"><MotionStory>
    <section className="inner-page-hero shell">
      <p className="eyebrow hero-intro">INFIRALS / {pillar.name}</p>
      <h1>{title.split("\n").map(line => <span className="title-line" key={line}><span>{line}</span></span>)}</h1>
      <p className="hero-intro">{content?.intro ?? pillar.description}</p>
      <div className="inner-page-art appear"><Image src={`/assets/landing/gaming/${artwork}.webp`} alt={`Concept artwork for INFIRALS ${pillar.name}`} fill sizes="(max-width: 767px) 100vw, 1200px" /></div>
    </section>
    <section className="page-copy shell">
      <h2 className="appear">{content?.heading ?? (section === "realms" ? "Our shared history." : "Coming soon.")}</h2>
      <p className="appear">{content?.body ?? (section === "realms" ? "These worlds are part of our history. All three servers below are closed. Explore the memories that helped shape INFIRALS." : "Community merchandise is a future chapter. Products, pricing, availability, and delivery details will be shared when confirmed.")}</p>
      <div className="feature-list">
        {content?.features.map(feature => <article className="appear" key={feature.title}><h3>{feature.title}</h3><p>{feature.text}</p></article>)}
        {section === "realms" && legacy.map(world => <article className="appear" key={world.name}><p className="eyebrow">{world.period}</p><h3>{world.name}</h3><p>{world.description}</p><p>{world.details.join(" / ")}</p></article>)}
      </div>
      {content && <aside className="status-note appear"><h3>{content.noteTitle}</h3><p>{content.note}</p></aside>}
      <a href={discordUrl} target="_blank" rel="noopener noreferrer" className="editorial-link appear">Join the conversation <Icon name="arrow" size={20} /></a>
    </section>
  </MotionStory></main>;
}
