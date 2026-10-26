"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowUpIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import { DiscordLogoIcon, YoutubeLogoIcon, LinkedinLogoIcon, InstagramLogoIcon } from "@/components/brand-icons";
import { discordUrl } from "@/content/site";
import type { ContentNavigation } from "@/lib/content/types";
import { contentNavigationLinks } from "@/lib/content/discovery";
import { BrandLogo } from "./brand-logo";
import s from "./site-footer-legacy.module.css";

const socials = [
  { label: "YouTube", href: "https://www.youtube.com/@infirals", Icon: YoutubeLogoIcon },
  { label: "Instagram", href: "https://www.instagram.com/infirals/", Icon: InstagramLogoIcon },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/infirals/", Icon: LinkedinLogoIcon },
  { label: "Discord", href: discordUrl, Icon: DiscordLogoIcon },
];
export function SiteFooter({ profilePreview = false, contentNavigation = { guides: false, news: false } }: { profilePreview?: boolean; contentNavigation?: ContentNavigation } = {}) {
  const pathname = usePathname();
  const footer = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = footer.current;
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!element || !header) return;
    const measure = () => element.style.setProperty("--footer-header-bottom", Math.max(0, header.getBoundingClientRect().bottom) + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [pathname]);
  if (pathname.startsWith("/u/") || pathname === "/account/profile/edit" || pathname === "/realms" || pathname === "/auth" || (pathname === "/dev/profile-design" && !profilePreview)) return null;
  const groups = [
    { title: "Explore", links: [{ label: "Realms", href: "/realms" }, { label: "Creators", href: "/creators" }, { label: "Esports", href: "/esports" }] },
    { title: "Discover", links: [...contentNavigationLinks(contentNavigation), { label: "Blog", href: "/blog" }] },
    { title: "Coming next", links: [{ label: "xStudio", href: "/xstudios", status: "Planned" }, { label: "xSkills", href: "/xskills", status: "Planned" }, { label: "Store", href: "/store", status: "Coming soon" }] },
    { title: "Company", links: [{ label: "About us", href: "/about" }, { label: "Our team", href: "/about#team" }, { label: "Careers", href: "/careers" }] },
  ];
  return <footer ref={footer} className={"reference-footer " + s.footer} data-nav-tone="dark"><div className={s.inner}>
    <div className={s.heading}><h2>Keep in touch.</h2><div className={s.actions}><a className={s.primary} href={discordUrl} target="_blank" rel="noopener noreferrer">Join Discord<ArrowUpRightIcon size={18} aria-hidden="true" /></a><Link href="/about">About INFIRALS<ArrowUpRightIcon size={18} aria-hidden="true" /></Link></div></div>
    <div className={s.grid}><div className={s.intro}><Link href="/" className={s.brand} aria-label="INFIRALS home"><BrandLogo decorative />INFIRALS</Link><p>A community for gaming and creative work.</p><div className={s.socials}>{socials.map(({ label, href, Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={"INFIRALS on " + label}><Icon size={19} aria-hidden="true" /></a>)}</div></div>
      {groups.map(group => <nav className={s.links} key={group.title} aria-label={"Footer " + group.title}><h3>{group.title}</h3>{group.links.map(link => <Link key={link.href} href={link.href}>{link.label}{"status" in link && <small>{link.status}</small>}</Link>)}</nav>)}
    </div>
    <div className={s.bottom}><p>© 2026 INFIRALS. All rights reserved.</p><nav className={s.legal} aria-label="Legal"><Link href="/terms">Terms of Service</Link><Link href="/privacy">Privacy &amp; Cookie Policy</Link></nav><a className={s.back} href="#top" onClick={event => { event.preventDefault(); window.dispatchEvent(new Event("infirals:scroll-top")); window.scrollTo({ top: 0, behavior: "instant" }); }}>Back to top<ArrowUpIcon size={18} aria-hidden="true" /></a></div>
  </div></footer>;
}
