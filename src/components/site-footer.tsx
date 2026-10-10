"use client";
import { contactEmail } from "@/lib/metadata";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpIcon, DiscordLogoIcon, YoutubeLogoIcon, LinkedinLogoIcon, InstagramLogoIcon } from "@phosphor-icons/react";
import { discordUrl } from "@/content/site";
import { BrandLogo } from "./brand-logo";
import { LegacyFooter } from "./legacy-footer";
import { isCompanyRoute } from "@/lib/company-routes";
import { CookieSettingsButton } from "@/components/privacy/browser-preferences";
const groups = [
  {title:"Platform", links:[["xStudio","/xstudios"],["xSkills","/xskills"],["Store","/store"]]},
  {title:"Our worlds", links:[["Minecraft Realms","/realms"],["Esports","/esports"],["Creators","/creators"],["Events & Giveaways","/#services"]]},
  {title:"Community", links:[["Our vision","/about#vision"],["Our creators","/#creators"],["SMP collection","/#realms"],["Join INFIRALS","/#register"]]},
  {title:"Company", links:[["About us","/about"],["Blog","/blog"],["Careers","/careers"],["Future platforms","/about#future-platforms"]]},
];
export function SiteFooter() {
  const pathname=usePathname();
  const comingSoon = ["/store", "/xstudios", "/xskills"].includes(pathname);
  if(pathname==="/realms") return null;
  if(pathname!=="/" && pathname!=="/creators" && pathname!=="/esports" && !comingSoon && !isCompanyRoute(pathname)) return <LegacyFooter/>;
  return <footer className={`reference-footer${comingSoon ? " store-footer" : ""}`} data-nav-tone={comingSoon ? "canvas" : "dark"}><div className="home-container">
    <div className="reference-footer-grid"><div><Link href="/" className="wordmark" aria-label="INFIRALS home"><BrandLogo decorative/>INFIRALS</Link><p>Have questions or want to chat?</p><a href={discordUrl} target="_blank" rel="noopener noreferrer" className="reference-footer-contact">Drop us a line on Discord →</a><div className="reference-footer-community"><span>COMMUNITY SUPPORT</span><a href={discordUrl} target="_blank" rel="noopener noreferrer"><DiscordLogoIcon size={17} aria-hidden="true" style={{display:"inline",marginRight:8}}/>Join our Discord community for support</a></div></div>{groups.map(group => <nav key={group.title} aria-label={group.title}><h3>{group.title}</h3>{group.links.map(([name,href]) => <Link href={href} key={name}>{name}</Link>)}</nav>)}</div>
    <div className="reference-footer-bottom"><div><a href="#top" onClick={event => {event.preventDefault();window.dispatchEvent(new Event("infirals:scroll-top"));window.scrollTo({top:0,behavior:"instant"});}}>Back to top <ArrowUpIcon size={16} aria-hidden="true"/></a><p>INFIRALS © 2026 | All rights reserved</p></div><div className="footer-placeholder"><a href={`mailto:${contactEmail}`}>{contactEmail}</a><Link href="/privacy">Privacy &amp; cookies</Link><CookieSettingsButton /></div><div className="footer-socials"><a href="https://www.youtube.com/@infirals" target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on YouTube"><YoutubeLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href="https://www.linkedin.com/company/infirals/" target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on LinkedIn"><LinkedinLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href="https://www.instagram.com/infirals/" target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on Instagram"><InstagramLogoIcon size={25} aria-hidden="true"/></a><a href={discordUrl} target="_blank" rel="noopener noreferrer" aria-label="INFIRALS on Discord"><DiscordLogoIcon size={25} weight="fill" aria-hidden="true"/></a></div></div>
  </div></footer>;
}
