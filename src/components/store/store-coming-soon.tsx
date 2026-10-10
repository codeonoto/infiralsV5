"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DiscordLogoIcon, YoutubeLogoIcon, InstagramLogoIcon, LinkedinLogoIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { discordUrl } from "@/content/site";
import { setRadialFillOrigin } from "@/components/radial-fill";

const socials = [
  { name: "Discord", href: discordUrl, icon: DiscordLogoIcon },
  { name: "YouTube", href: "https://www.youtube.com/@infirals", icon: YoutubeLogoIcon },
  { name: "Instagram", href: "https://www.instagram.com/infirals/", icon: InstagramLogoIcon },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/infirals/", icon: LinkedinLogoIcon },
];

type ComingSoonContent = {
  name: string;
  image: string;
  alt: string;
  headline: [string, string];
  marker: string;
};

const storeContent: ComingSoonContent = {
  name: "Store",
  image: "/assets/store/saluting-teddy-logo-flipped.webp",
  alt: "A saluting teddy wearing a mint beanie and a black T-shirt with the embroidered INFIRALS logo.",
  headline: ["A little INFIRALS,", "off-screen."],
  marker: "stay tuned!",
};

export function StoreComingSoon({ content = storeContent, coveredBy }: { content?: ComingSoonContent; coveredBy?: string }) {
  const root = useRef<HTMLElement>(null);
  // Coming-soon motion is explicitly enabled by the user; leave global site preferences alone.
  const [paused, setPaused] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const rows = Array.from(element.querySelectorAll<HTMLElement>(".store-type-row"));
    const cover = coveredBy ? document.querySelector<HTMLElement>(coveredBy) : null;
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      const coverTop = cover?.getBoundingClientRect().top ?? Infinity;
      const canPlay = !paused && !document.hidden;
      const activeRows = rows.map(row => canPlay && row.dataset.visible === "true" && row.getBoundingClientRect().top < coverTop);
      rows.forEach((row, index) => {
        row.dataset.active = String(activeRows[index]);
      });
    };
    const schedule = () => { if (!frame && rows.some(row => row.dataset.visible === "true")) frame = requestAnimationFrame(sync); };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { (entry.target as HTMLElement).dataset.visible = String(entry.isIntersecting); });
      sync();
    }, { threshold: 0 });
    rows.forEach(row => observer.observe(row));
    document.addEventListener("visibilitychange", sync);
    if (cover) {
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("infirals:surface", schedule);
    }
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(frame);
      if (cover) {
        window.removeEventListener("scroll", schedule);
        window.removeEventListener("infirals:surface", schedule);
      }
      rows.forEach(row => { delete row.dataset.active; delete row.dataset.visible; });
    };
  }, [paused, coveredBy]);

  function notify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // No email service exists yet. Never report a subscription or retain an address.
    setMessage("Email notifications aren’t open yet. Follow INFIRALS below for launch updates.");
  }

  return <section ref={root} className="store-stage" data-nav-tone="canvas" aria-labelledby="store-title">
    <div className="store-topline"><span className="store-status">INFIRALS {content.name.toUpperCase()}</span><button className="store-motion-control" onClick={() => setPaused(value => !value)} aria-label={paused ? "Resume background animation" : "Pause background animation"} aria-pressed={paused}>{paused ? <PlayIcon size={15} weight="fill" aria-hidden="true" /> : <PauseIcon size={15} weight="fill" aria-hidden="true" />}</button></div>
    <h1 id="store-title" className="sr-only">INFIRALS {content.name}. Coming soon.</h1>
    <div className="store-type-wall" aria-hidden="true">
      {[0, 1, 2, 3].map(row => <div className="store-type-row" key={row}>
        <div className="store-type-track">{[0, 1].map(copy => <div className="store-type-repeat" key={copy}>
          <span>COMING</span><span>SOON</span><span>COMING</span><span>SOON</span>
        </div>)}</div>
      </div>)}
    </div>
    <div className="store-center">
      <div className="store-mascot"><Image src={content.image} alt={content.alt} width={800} height={1200} sizes="(max-width: 600px) 340px, 470px" preload /><span className="store-scribble" aria-hidden="true">{content.marker}</span></div>
      <div className="store-invite">
        <h2><span className="store-headline-strip">{content.headline[0]}</span><br /><span className="store-headline-strip">{content.headline[1]}</span></h2>
        <form className="store-email" onSubmit={notify} aria-label={`${content.name} launch notifications`}>
          <label className="sr-only" htmlFor="store-email">Your email address</label>
          <input id="store-email" name="email" type="email" autoComplete="email" placeholder="Enter your email address" required aria-describedby="store-email-status" />
          <button type="submit" onPointerEnter={setRadialFillOrigin}><span>Notify Me</span></button>
        </form>
        <p id="store-email-status" className="store-form-note" role="status">{message || "Email notifications open soon. Find us below in the meantime."}</p>
        <nav className="store-socials" aria-label="INFIRALS social profiles">{socials.map(({ name, href, icon: SocialIcon }) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`INFIRALS on ${name}`} onPointerEnter={setRadialFillOrigin}><SocialIcon size={23} weight={name === "Instagram" ? "regular" : "fill"} aria-hidden="true" /></a>)}</nav>
      </div>
    </div>
  </section>;
}
