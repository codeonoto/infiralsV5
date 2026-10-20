"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeftIcon, ArrowRightIcon, XIcon } from "@phosphor-icons/react";
import { realmsFontClasses } from "@/app/realms/fonts";

type ArchiveImage = { name: string; image: string; alt: string };

export function ArchiveGallery({ images, title = "From the world archive", description = "Spirals MC scenes reinterpreted as print illustrations. Select a scene for a closer look." }: { images: readonly ArchiveImage[]; title?: string; description?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<ArchiveImage | null>(null);
  const [failed, setFailed] = useState(false);
  function move(direction: number) {
    const element = track.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.75, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className="realms-gallery">
    <div className="realms-gallery-heading"><div><h3>{title}</h3><p>{description}</p></div><div className="realms-gallery-controls"><button aria-label="Previous archive images" onClick={() => move(-1)}><ArrowLeftIcon size={23} aria-hidden="true" /></button><button aria-label="Next archive images" onClick={() => move(1)}><ArrowRightIcon size={23} aria-hidden="true" /></button></div></div>
    <div className="realms-gallery-track" ref={track} role="region" aria-label="Spirals illustration gallery" tabIndex={0} onKeyDown={event => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); } }}>
      {images.map(item => <figure key={item.image}><button aria-label={`Enlarge ${item.name}`} onClick={() => { setFailed(false); setSelected(item); }}><Image src={item.image} alt={item.alt} width={900} height={600} sizes="(max-width: 767px) 85vw, 38vw" /></button><figcaption>{item.name}</figcaption></figure>)}
    </div>
    <Dialog.Root open={!!selected} onOpenChange={open => { if (!open) setSelected(null); }}><Dialog.Portal><Dialog.Overlay className="realms-lightbox-overlay" /><Dialog.Content className={`realms-lightbox ${realmsFontClasses}`}>
      <div className="realms-lightbox-top"><Dialog.Title>{selected?.name}</Dialog.Title><Dialog.Close aria-label="Close enlarged image"><XIcon size={26} aria-hidden="true" /></Dialog.Close></div><Dialog.Description>Print illustration based on a screenshot from the closed Spirals MC world.</Dialog.Description>
      {selected && (failed ? <p role="alert">This image could not load. Close this view and try again.</p> : <Image src={selected.image} alt={selected.alt} width={1800} height={1100} sizes="94vw" onError={() => setFailed(true)} />)}
    </Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}
