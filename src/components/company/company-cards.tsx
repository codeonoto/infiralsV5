"use client";
import Link from "next/link";
import { BriefcaseIcon, GraduationCapIcon, ShoppingBagIcon } from "@phosphor-icons/react";
import { CreatorCardSurface } from "@/components/creator-card-surface";
import { Icon } from "@/components/icon";
import { setRadialFillOrigin } from "@/components/radial-fill";
import styles from "./company.module.css";

const platforms = [
  {name:"xStudio",href:"/xstudios",Icon:BriefcaseIcon,status:"Planned platform",tags:["Create","Collaborate"],text:"A planned creative-services platform connecting creators, gaming communities, and digital projects with freelance talent."},
  {name:"xSkills",href:"/xskills",Icon:GraduationCapIcon,status:"Planned platform",tags:["Learn","Apply"],text:"A planned learning platform for practical creative and digital skills. Learn, apply, share, and prepare for future opportunities."},
  {name:"Store",href:"/store",Icon:ShoppingBagIcon,status:"Coming soon",tags:["Community","Merchandise"],text:"A coming-soon chapter for community merchandise. Products, pricing, availability, and delivery details are still to be confirmed."},
];
export function FuturePlatformCards() {
  return <div className={styles.platforms}>{platforms.map((platform,index) => <div className="creator-entry" key={platform.name} data-company-reveal>
    <CreatorCardSurface tone={index === 1 ? "pink" : "green"} className={styles.platformCard}>
      <span className={styles.platformBadge}><platform.Icon size={29} weight="fill" aria-hidden="true"/></span>
      <div className={styles.platformContent}><span className={styles.status}><i aria-hidden="true"/>{platform.status}</span><h4>{platform.name}</h4><div className="creator-tags">{platform.tags.map((tag,i) => <span key={tag}><i aria-hidden="true" style={{background:i ? "#e8bb16" : "#24bb72"}}/>{tag}</span>)}</div><p>{platform.text}</p></div>
      <Link href={platform.href} className={styles.platformLink}>Explore the direction<Icon name="arrow" size={22}/></Link>
    </CreatorCardSurface>
  </div>)}</div>;
}
export function BlogPreviewCard({title}: {title:string}) {
  return <article className={styles.blog} tabIndex={0} onPointerEnter={setRadialFillOrigin} aria-label={`${title}. Blog coming soon.`} data-company-reveal>
    <div className={styles.blogSpace} aria-hidden="true"/><div><span>Blog<span className={styles.blogArrow}><Icon name="arrow" size={24}/><Icon name="arrow" size={24}/></span></span><h3>{title}</h3><p>Coming soon · Articles are being prepared.</p></div>
  </article>;
}
