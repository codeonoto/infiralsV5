"use client";
import Link from "next/link";
import { SiteThemeControl, useSiteTheme } from "../site-theme";
import { usePublicNavbarTone } from "./use-public-navbar-tone";
import { NavbarMenuSurface } from "./navbar-menu-surface";
import "./public-navbar.css";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useMotionPreference } from "@/lib/motion-preference";
import { ListIcon, XIcon, CaretDownIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import { YoutubeLogoIcon, DiscordLogoIcon, InstagramLogoIcon, LinkedinLogoIcon } from "@/components/brand-icons";
import { Popover } from "radix-ui";
import "../desktop-navigation.css";
import { publicNavbarLinks, publicNavbarDesktopQuery } from "./public-navbar-model";
import { discordUrl, xSkillLaunchPath } from "@/content/site";
import { BrandLogo } from "../brand-logo";
import { RegisterButton } from "../register-button";
import { setMenuFillOrigin } from "../radial-fill";
const ProfileMenu = dynamic(() => import("../accounts/profile-menu").then(module => module.ProfileMenu), {ssr:false});
const ProfileUtilities = dynamic(() => import("../account/profile-design/profile-toolbar").then(module => module.ProfileUtilities), {ssr:false});
import { useNavbarAccount } from "../accounts/use-navbar-account";
import { useNavbarPanelTone } from "../accounts/use-navbar-panel-tone";
import { contentNavigationPath } from "@/lib/content/navigation-path";
import type { ContentNavigation } from "@/lib/content/types";


function NavMarker() {
  return <svg className="nav-marker" viewBox="0 0 120 15" preserveAspectRatio="none" aria-hidden="true"><path d="M4 9 Q35 2 115 7 M10 12 Q58 6 108 10"/></svg>;
}

function DesktopNavigation({ pathname, contentNavigation }: { pathname: string; contentNavigation: ContentNavigation }) {
  const {primary:desktopLinks,groups,trailing}=publicNavbarLinks(contentNavigation);
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpened = useRef(false);
  const panel = useNavbarPanelTone(!!expanded, true, expanded);
  const canHover = () => matchMedia(`${publicNavbarDesktopQuery} and (hover: hover) and (pointer: fine)`).matches;
  const cancelClose = () => { if (closeTimer.current) clearTimeout(closeTimer.current); };
  const scheduleClose = () => { cancelClose(); closeTimer.current = setTimeout(() => setExpanded(null), 160); };
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  useEffect(() => {
    const close = () => { if (closeTimer.current) clearTimeout(closeTimer.current); hoverOpened.current = false; setExpanded(null); };
    window.addEventListener("infirals:close-navbar-menus", close);
    return () => window.removeEventListener("infirals:close-navbar-menus", close);
  }, []);
  return <nav className="public-nav" aria-label="Main navigation">
    {desktopLinks.map(({ label, href }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}<NavMarker/></Link>)}
    {groups.map(group => <Popover.Root key={group.label} open={expanded === group.label} onOpenChange={value => setExpanded(value ? group.label : null)}>
      <Popover.Trigger className="nav-label desktop-dropdown-trigger" onPointerEnter={event => { if (event.pointerType === "mouse" && canHover()) { cancelClose(); hoverOpened.current = true; setExpanded(group.label); } }} onPointerLeave={event => { if (event.pointerType === "mouse" && canHover() && hoverOpened.current) scheduleClose(); }} onClick={event => { if (event.detail > 0 && canHover()) event.preventDefault(); else hoverOpened.current = false; }} data-current={group.items.some(item => pathname === item.href.split("#")[0] || pathname.startsWith(`${item.href}/`)) || undefined}>{group.label}<CaretDownIcon size={15} aria-hidden="true"/><NavMarker/></Popover.Trigger>
      <Popover.Portal><NavbarMenuSurface ref={panel} className="desktop-dropdown" sideOffset={16} align="end" collisionPadding={20} aria-label={group.label} onPointerEnter={cancelClose} onPointerLeave={event => { if (event.pointerType === "mouse" && canHover() && hoverOpened.current) scheduleClose(); }} onOpenAutoFocus={event => { if (hoverOpened.current) event.preventDefault(); }} onCloseAutoFocus={event => { if (hoverOpened.current) event.preventDefault(); }}>
        <p className="desktop-dropdown-heading">{group.label}</p>
        {group.items.map(item => <Popover.Close asChild key={item.href}><Link href={item.href} className="desktop-dropdown-link" aria-current={!item.href.includes("#") && pathname === item.href ? "page" : undefined}><span className="desktop-dropdown-text">{item.label}<NavMarker/></span><ArrowUpRightIcon size={20} aria-hidden="true"/></Link></Popover.Close>)}

      </NavbarMenuSurface></Popover.Portal>
    </Popover.Root>)}
    <Link href={trailing.href} aria-current={pathname === trailing.href ? "page" : undefined}>{trailing.label}<NavMarker/></Link>
  </nav>;
}

const pageLabels: Record<string, string> = { [xSkillLaunchPath]: "xSkill", "/about": "ABOUT", "/career": "CAREERS", "/careers": "CAREERS", "/terms": "TERMS", "/privacy": "PRIVACY & COOKIES" };
function PageLabel({ pathname }: { pathname: string }) {
  const isXSkill = pathname === xSkillLaunchPath;
  const liveGlow = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const glow = liveGlow.current;
    if (!isXSkill || !glow) return;

    const media = gsap.matchMedia();
    media.add({
      fullMotion: "(prefers-reduced-motion: no-preference)",
      reducedMotion: "(prefers-reduced-motion: reduce)",
    }, context => {
      if (context.conditions?.reducedMotion) {
        gsap.fromTo(glow, { opacity: 0.16 }, {
          opacity: 0.88,
          duration: 1.35,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });
        return;
      }

      gsap.to(glow, {
        keyframes: {
          "0%": { scale: 0.75, opacity: 0 },
          "24%": { opacity: 0.9 },
          "100%": { scale: 2.5, opacity: 0 },
          easeEach: "none",
        },
        duration: 1.65,
        ease: "power1.out",
        repeat: -1,
        repeatDelay: 0.3,
      });
    });
    return () => media.revert();
  }, [isXSkill]);

  const label = pathname === "/guides" || pathname.startsWith("/guides/") ? "GUIDE" : pathname === "/news" || pathname.startsWith("/news/") ? "NEWS" : pathname === "/blog" || pathname.startsWith("/blog/") ? "BLOG" : pathname.startsWith("/careers") ? "CAREERS" : pageLabels[pathname];
  return label ? (
    <span className="wordmark-page" aria-hidden="true">
      {isXSkill && (
        <span className="xskill-label-live">
          <span ref={liveGlow} className="xskill-label-glow" />
        </span>
      )}
      {label}
    </span>
  ) : null;
}

export function PublicSiteHeader({ contentNavigation = { guides: false, news: false } }: { contentNavigation?: ContentNavigation }) {
  const {mobile:mobileGroups}=publicNavbarLinks(contentNavigation);
  const pathname = contentNavigationPath(usePathname());
  const account = useNavbarAccount();
  const {mode} = useSiteTheme();
  const [open, setOpen] = useState(false);
  const motionEnabled = useMotionPreference();
  const menuMotion = motionEnabled;
  const header = useRef<HTMLElement>(null);
  usePublicNavbarTone(header, pathname, mode, motionEnabled);
  return <header ref={header} className="site-header public-navbar" data-public-navbar="" data-initial-tone={pathname === xSkillLaunchPath ? "xskill" : pathname === "/creators" ? "creators" : pathname === "/about" || pathname === "/esports/about" || pathname.startsWith("/careers") ? "dark" : "canvas"} data-auth={pathname === "/auth" || pathname.startsWith("/account")} data-creators={pathname === "/creators"} data-esports-about={pathname === "/esports/about"} data-tone={pathname === "/esports/about" || pathname === "/about" || pathname.startsWith("/careers") ? "dark" : "canvas"} data-home={pathname === "/"} data-about={pathname === "/about" || pathname.startsWith("/careers")}>
    <div className="public-hero-glass" aria-hidden="true"/>
    <div className="public-inner">
      <Link className="public-wordmark" href="/" aria-label="INFIRALS home" aria-current={pathname === "/" ? "page" : undefined} onClick={event => { if (pathname === "/") {event.preventDefault(); window.dispatchEvent(new Event("infirals:scroll-top")); window.scrollTo({top:0,behavior:"instant"});} }}><BrandLogo decorative/><span className="wordmark-name">INFIRALS<NavMarker/></span><PageLabel pathname={pathname}/></Link>
      <DesktopNavigation key={pathname} pathname={pathname} contentNavigation={contentNavigation}/>
      <div className="public-actions"><SiteThemeControl/><div className="public-account-actions">{account ? <><ProfileUtilities className="public-utilities" navbar/><ProfileMenu {...account} navbar avatarLayout="compact" /></> : account === undefined ? <span className="public-account-pending" aria-hidden="true"/> : <RegisterButton className="public-register"/>}</div><Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button className="public-menu-button" aria-label="Open navigation"><ListIcon size={24} aria-hidden="true"/></button></Dialog.Trigger><Dialog.Portal forceMount><AnimatePresence>
        {open && <Dialog.Overlay forceMount asChild key="menu-overlay"><motion.div className="registration-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:menuMotion ? .3 : 0}}/></Dialog.Overlay>}
        {open && <Dialog.Content forceMount asChild key="mobile-menu"><motion.div className="reference-mobile-menu" initial={{y:menuMotion ? "-100%" : 0,opacity:menuMotion ? .65 : 1}} animate={{y:0,opacity:1}} exit={{y:menuMotion ? "-100%" : 0,opacity:menuMotion ? .65 : 0}} transition={{duration:menuMotion ? .48 : 0,ease:[.22,1,.36,1]}}>
        <Dialog.Title className="sr-only">INFIRALS navigation</Dialog.Title>
        <Dialog.Description className="sr-only">Explore our platforms, worlds, creators and community.</Dialog.Description>
        <div className="mobile-menu-top"><SiteThemeControl/><Dialog.Close className="mobile-menu-close" aria-label="Close navigation"><XIcon size={24} aria-hidden="true"/></Dialog.Close>{account === undefined ? null : <Link className="mobile-menu-register" href={account ? "/account" : "/auth"} onClick={() => setOpen(false)}>{account ? "My Profile" : "Register now"}</Link>}</div>
        <nav aria-label="Mobile navigation" onPointerOver={setMenuFillOrigin}>
          <Link href="/" className="mobile-menu-brand" aria-label="INFIRALS home" onClick={() => setOpen(false)}><BrandLogo decorative/><span>INFIRALS</span></Link>
          {mobileGroups.map((group,index) => <div className="mobile-menu-page-group" key={group[0].href}>
            {index > 0 && <span className="mobile-menu-divider" aria-hidden="true"/>}
            {group.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`)) ? "page" : undefined} onClick={() => setOpen(false)}>{item.label}<NavMarker/></Link>)}
          </div>)}
        </nav>
        <div className="mobile-menu-socials"><a href="https://www.youtube.com/@infirals" aria-label="INFIRALS on YouTube"><YoutubeLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href={discordUrl} aria-label="INFIRALS on Discord"><DiscordLogoIcon size={25} weight="fill" aria-hidden="true"/></a><a href="https://www.instagram.com/infirals/" aria-label="INFIRALS on Instagram"><InstagramLogoIcon size={25} aria-hidden="true"/></a><a href="https://www.linkedin.com/company/infirals/" aria-label="INFIRALS on LinkedIn"><LinkedinLogoIcon size={25} weight="fill" aria-hidden="true"/></a></div>
      </motion.div></Dialog.Content>}
      </AnimatePresence></Dialog.Portal></Dialog.Root></div>
    </div>

  </header>;
}
