"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpIcon } from "@phosphor-icons/react";
import { DiscordLogoIcon, YoutubeLogoIcon, LinkedinLogoIcon, InstagramLogoIcon } from "@/components/brand-icons";
import { discordUrl } from "@/content/site";
import { BrandLogo } from "./brand-logo";
const groups = [
  {title:"Platform", links:[["xStudio","/xstudios"],["xSkills","/xskills"],["Store","/store"]]},
  {title:"Our worlds", links:[["Minecraft Realms","/realms"],["Esports","/esports"],["Creators","/creators"],["Events & Giveaways","/#services"]]},
  {title:"Community", links:[["Our vision","/about#vision"],["Our creators","/#creators"],["SMP collection","/#realms"],["Join INFIRALS","/#register"]]},
  {title:"Company", links:[["About us","/about"],["Blog","/blog"],["Careers","/careers"],["Our team","/about#team"]]},
];
export function SiteFooter({ profilePreview = false }: { profilePreview?: boolean } = {}) {
  const pathname=usePathname();
  if(pathname.startsWith("/u/") || pathname==="/account/profile/edit" || pathname==="/realms" || pathname==="/auth" || (pathname==="/dev/profile-design" && !profilePreview)) return null;
  return <footer className="reference-footer" data-nav-tone="dark"><div className="home-container">
    <div className="reference-footer-grid"><div><Link href="/" className="wordmark" aria-label="INFIRALS home"><BrandLogo decorative/>INFIRALS</Link><p>Have questions or want to chat?</p><a href={discordUrl} target="_blank" rel="noopener noreferrer" className="reference-footer-contact">Drop us a line on Discord →</a><div className="reference-footer-community"><span>COMMUNITY SUPPORT</span><a href={discordUrl} target="_blank" rel="noopener noreferrer"><DiscordLogoIcon size={17} aria-hidden="true" style={{display:"inline",marginRight:8}}/>Join our Discord community for support</a></div></div>{groups.map(group => <nav key={group.title} aria-label={group.title}><h3>{group.title}</h3>{group.links.map(([name,href]) => <Link href={href} key={name}>{name}</Link>)}</nav>)}</div>
    <div className="reference-footer-bottom"><div><a href="#top" onClick={event => {event.preventDefault();window.dispatchEvent(new Event("infirals:scroll-top"));window.scrollTo({top:0,behavior:"instant"});}}>Back to top <ArrowUpIcon size={16} aria-hidden="true"/></a><p>INFIRALS © 2026 | All rights reserved</p></div><div className="footer-socials"><a href="https://www.youtube.com/@infirals" target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on YouTube"><YoutubeLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href="https://www.linkedin.com/company/infirals/" target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on LinkedIn"><LinkedinLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href="https://www.instagram.com/infirals/" target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on Instagram"><InstagramLogoIcon size={25} aria-hidden="true"/></a><a href={discordUrl} target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on Discord"><DiscordLogoIcon size={25} weight="fill" aria-hidden="true"/></a></div><nav className="footer-legal" aria-label="Legal"><Link href="/terms">Terms of services</Link><Link href="/privacy">Privacy &amp; cookies</Link></nav></div>
  </div></footer>;
}
