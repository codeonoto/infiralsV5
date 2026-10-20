import Link from "next/link";
import { pillars } from "@/content/site";
import { Icon } from "./icon";
export function EcosystemGrid() {
  return <section className="ecosystem shell section-space" id="ecosystem"><header className="section-heading reveal"><span className="eyebrow">The ecosystem</span><h2>Find your next world.</h2><p>Six paths to explore. One community connecting them.</p></header><div className="ecosystem-grid">{pillars.map(pillar => <Link href={`/${pillar.slug}`} key={pillar.slug} className={`ecosystem-card ecosystem-${pillar.slug} reveal`}><div className="pillar-top"><Icon name={pillar.icon} size={30} /><Icon name="arrow" size={23} /></div><div className="pillar-copy"><span className="pillar-verb">{pillar.verb}</span><h3>{pillar.name}</h3><p>{pillar.description}</p><span className="pillar-status">{pillar.status}</span></div></Link>)}</div></section>;
}
