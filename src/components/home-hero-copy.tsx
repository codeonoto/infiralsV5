"use client";

import Image from "next/image";
import Link from "next/link";
import { xSkillUrl } from "@/content/site";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MorphingText } from "./ui/morphing-text";
import { BubbleText } from "./ui/bubble-text";

const heroWords = ["PLAY.", "CREATE.", "BELONG."];
const desktopQuery = "(min-width: 601px)";
const serverDesktop = () => false;
const getDesktop = () => window.matchMedia(desktopQuery).matches;
function subscribeDesktop(update: () => void) {
  const query = window.matchMedia(desktopQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

export function HomeHeroCopy() {
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const desktop = useSyncExternalStore(subscribeDesktop, getDesktop, serverDesktop);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={root} className="home-hero-copy">
    <h1 className="home-hero-title hero-morph-title">
      <span className="sr-only">Born to play, create and belong.</span>
      <span className="home-title-line" aria-hidden="true"><span>BORN TO</span></span>
      <span className="hero-morph-word hero-morph-mobile" aria-hidden="true">PLAY.</span>
      <span aria-hidden="true"><MorphingText texts={heroWords} active={visible && desktop} holdDuration={2.4} morphDuration={.9} className="hero-morph-word hero-morph-desktop" /></span>
    </h1>
    <p className="hero-community-intro">
      <BubbleText className="hero-intro-desktop" text="INFIRALS started with Minecraft and the friendships built around it. Today, we bring players and creators together to share ideas, build projects and stay connected. Our next chapter includes practical learning and creative services, shaped by the people who make this community their own." underline={["Minecraft", "players and creators"]} />
      <BubbleText className="hero-intro-mobile" text={"Play, create and connect.\nA community built on Minecraft.\nA home for players and creators."} underline={["Minecraft", "players and creators"]} />
    </p>
    <div className="hero-ecosystem">
      <p className="hero-platforms-label">Our platforms &amp; services</p>
      <div className="hero-platform-links">
        <Link href={xSkillUrl} className="hero-platform-link" aria-label="Explore xSkill, our learning platform">
          <span className="hero-platform-mark"><Image src="/brand/xskill.png" alt="" width={100} height={100} sizes="(max-width: 600px) 34px, (max-width: 1000px) 42px, 70px" /></span>
          <span>XSKILL</span>
        </Link>
        <Link href="/xstudios" className="hero-platform-link" aria-label="Explore xStudio, our planned creative services platform">
          <span className="hero-platform-mark"><Image src="/brand/xstudio.png" alt="" width={100} height={100} sizes="(max-width: 600px) 34px, (max-width: 1000px) 42px, 70px" /></span>
          <span>XSTUDIO</span>
        </Link>
        <Link href="/realms" className="hero-platform-link" aria-label="Explore Realms, our Minecraft worlds and server archive">
          <span className="hero-platform-mark"><Image className="hero-realms-logo-light" src="/brand/infxminecraft-black.png" alt="" width={100} height={100} sizes="(max-width: 600px) 34px, (max-width: 1000px) 42px, 70px" /><Image className="hero-realms-logo-dark" src="/brand/infxminecraft-dark.png" alt="" width={100} height={100} sizes="(max-width: 600px) 34px, (max-width: 1000px) 42px, 70px" /></span>
          <span>REALMS</span>
        </Link>
      </div>
    </div>
  </div>;
}
