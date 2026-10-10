"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRightIcon, ListIcon, XIcon } from "@phosphor-icons/react";
import { discordUrl, navigation } from "@/content/site";
import { BrandLogo } from "./brand-logo";
import { RegisterButton } from "./register-button";
import { RealmsHeader } from "./realms/realms-header";

const mobileGroups = [
  {label:"Platform", href:"/#xstudio", links:[{label:"xStudios",href:"/xstudios"},{label:"xSkills",href:"/xskills"},{label:"Store",href:"/store"}]},
  {label:"Our worlds", href:"/#services", links:[{label:"Minecraft Realms",href:"/realms"},{label:"Esports",href:"/esports"},{label:"Events & giveaways",href:"/#services"}]},
  {label:"Creators", href:"/#creators", links:[{label:"Our creators",href:"/#creators"},{label:"Creator vision",href:"/creators"}]},
  {label:"Community", href:discordUrl, links:[{label:"SMP collection",href:"/#realms"},{label:"Join Discord",href:discordUrl}]},
  {label:"Company", href:"/about", links:[{label:"About INFIRALS",href:"/about"},{label:"Blog",href:"/blog"},{label:"Careers",href:"/careers"},{label:"Our vision",href:"/about#vision"},{label:"Future platforms",href:"/about#future-platforms"}]},
];

function NavMarker() {
  return <svg className="nav-marker" viewBox="0 0 120 15" preserveAspectRatio="none" aria-hidden="true"><path d="M4 9 Q35 2 115 7 M10 12 Q58 6 108 10"/></svg>;
}

const pageLabels: Record<string, string> = { "/about": "ABOUT", "/career": "CAREERS", "/careers": "CAREERS", "/terms": "TERMS" };
function PageLabel({ pathname }: { pathname: string }) {
  const label = pathname === "/blog" || pathname.startsWith("/blog/") ? "BLOG" : pathname.startsWith("/careers") ? "CAREERS" : pageLabels[pathname];
  return label ? <span className="wordmark-page" aria-hidden="true">{label}</span> : null;
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (pathname === "/realms" || pathname.startsWith("/blog/")) return;
    const element = header.current;
    if (!element) return;
    let frame = 0;
    delete element.dataset.creatorsWhite;
    const update = () => {
      frame = 0;
      const expandingChapter = document.querySelector<HTMLElement>(".home-black");
      const chapterTransform = expandingChapter ? getComputedStyle(expandingChapter).transform : "none";
      const chapterScale = chapterTransform === "none" ? 1 : new DOMMatrixReadOnly(chapterTransform).a;
      const headerRect = element.getBoundingClientRect();
      // End the glass before the dark surface enters its feathered area.
      const chapterNearHeader = !!expandingChapter && expandingChapter.getBoundingClientRect().top <= headerRect.bottom + 96;
      const heroRest = String(pathname === "/" && !chapterNearHeader && (window.scrollY <= 1 || chapterScale < 0.9999));
      const pixelRatio = window.devicePixelRatio || 1;
      const snap = (value: number) => Math.round(value * pixelRatio) / pixelRatio;
      const paths: Record<string, string[]> = {dark: [], white: []};
      document.querySelectorAll<HTMLElement>("[data-nav-tone]").forEach(section => {
        const tone = section.dataset.navTone || "canvas";
        if (!paths[tone]) return;
        const rect = section.getBoundingClientRect();
        if (rect.bottom <= headerRect.top || rect.top >= headerRect.bottom) return;
        const surface = section.matches(".home-black, .home-white") ? getComputedStyle(section, "::before") : getComputedStyle(section);
        const inset = section.matches(".home-black, .home-white") ? parseFloat(surface.left) || 0 : 0;
        const left = snap(rect.left - headerRect.left + inset);
        const right = snap(rect.right - headerRect.left - inset);
        const top = snap(rect.top - headerRect.top);
        const bottom = snap(rect.bottom - headerRect.top);
        const scale = rect.width / section.offsetWidth;
        const radius = Math.min((parseFloat(surface.borderTopLeftRadius) || 0) * scale, (right-left)/2);
        // Circular arcs match the actual CSS corners, even while the chapter scales.
        paths[tone].push(radius > 0 ? `M ${left+radius} ${top} H ${right-radius} A ${radius} ${radius} 0 0 1 ${right} ${top+radius} V ${bottom} H ${left} V ${top+radius} A ${radius} ${radius} 0 0 1 ${left+radius} ${top} Z` : `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`);
      });
      // Finish geometry reads before changing styles; unchanged masks need no write.
      if (element.dataset.heroRest !== heroRest) element.dataset.heroRest = heroRest;
      element.querySelectorAll<HTMLElement>(".header-tone-layer").forEach(layer => {
        const path = paths[layer.dataset.skin || ""]?.join(" ") || "M 0 0 H 0 V 0 Z";
        const clip = `path("${path}")`;
        if (layer.style.clipPath !== clip) layer.style.clipPath = clip;
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("resize", schedule);
    window.addEventListener("infirals:surface", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("infirals:surface", schedule); };
  }, [pathname]);
  if (pathname === "/realms") return <RealmsHeader />;
  return <header ref={header} className="site-header reference-header" data-creators={pathname === "/creators"} data-tone={pathname === "/esports" || pathname === "/about" || pathname === "/blog" || pathname.startsWith("/careers") ? "dark" : "canvas"} data-home={pathname === "/"} data-about={pathname === "/about" || pathname.startsWith("/blog") || pathname.startsWith("/careers")}>
    {pathname === "/" && <div className="header-hero-glass" aria-hidden="true" style={{backdropFilter:"blur(18px)",WebkitBackdropFilter:"blur(18px)"}}/>}
    <div className="header-inner">
      <Link className="wordmark" href="/" aria-label="INFIRALS home" aria-current={pathname === "/" ? "page" : undefined} onClick={event => { if (pathname === "/") {event.preventDefault(); window.dispatchEvent(new Event("infirals:scroll-top")); window.scrollTo({top:0,behavior:"instant"});} }}><BrandLogo decorative/><span className="wordmark-name">INFIRALS<NavMarker/></span><PageLabel pathname={pathname}/></Link>
      <nav className="desktop-nav reference-nav" aria-label="Main navigation">{navigation.map(({label,href}) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}<NavMarker/></Link>)}</nav>
      <div className="reference-nav-actions"><RegisterButton className="reference-register"/><Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button className="reference-menu-button" aria-label="Open navigation"><ListIcon size={24} aria-hidden="true"/></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="registration-overlay"/><Dialog.Content className="reference-mobile-menu">
        <Dialog.Title className="sr-only">INFIRALS navigation</Dialog.Title>
        <Dialog.Description className="sr-only">Explore our platforms, worlds, creators and community.</Dialog.Description>
        <div className="mobile-menu-top"><Dialog.Close className="mobile-menu-close" aria-label="Close navigation"><XIcon size={24} aria-hidden="true"/></Dialog.Close><Link className="mobile-menu-register" href="/#register" onClick={() => setOpen(false)}>Register now</Link></div>
        <nav aria-label="Mobile navigation">{mobileGroups.map(group => <div className="mobile-menu-group" key={group.label}><Link className="mobile-menu-heading" href={group.href} onClick={() => setOpen(false)}>{group.label}<ArrowRightIcon size={21} aria-hidden="true"/></Link><div className="mobile-menu-links">{group.links.map(item => <Link href={item.href} key={item.label} onClick={() => setOpen(false)}>{item.label}</Link>)}</div></div>)}</nav>
        <div className="mobile-menu-contact"><p>Have questions or want to chat?</p><a href={discordUrl}>Join our community <ArrowRightIcon size={17} aria-hidden="true"/></a></div>
      </Dialog.Content></Dialog.Portal></Dialog.Root></div>
    </div>
    {(pathname.startsWith("/blog/") ? ["white"] : ["dark","white"]).map(skin => <div key={skin} className="header-tone-layer" data-skin={skin} style={pathname.startsWith("/blog/") ? {clipPath:"inset(0)"} : undefined} aria-hidden="true" inert>
      <div className="header-inner"><span className="wordmark" data-current={pathname === "/" || undefined}><BrandLogo decorative/><span className="wordmark-name">INFIRALS<NavMarker/></span><PageLabel pathname={pathname}/></span><div className="desktop-nav reference-nav">{navigation.map(item => <span className="nav-label" data-current={pathname === item.href || undefined} key={item.href}>{item.label}<NavMarker/></span>)}</div><div className="reference-nav-actions"><span className="reference-register">Register now</span><span className="reference-menu-button"><ListIcon size={24}/></span></div></div>
    </div>)}
  </header>;
}
