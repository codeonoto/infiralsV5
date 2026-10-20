"use client";

import Image from "next/image";
import { useState } from "react";
import { spiralsLaunch, spiralsPlaylistId } from "@/content/realms-videos";

export function SpiralsLaunchPlayer() {
  const [playing, setPlaying] = useState(false);
  return <div className="spirals-video-player">
    {playing ? <iframe
      title="Spirals MC launch stream and playlist"
      src={`https://www.youtube-nocookie.com/embed/${spiralsLaunch.id}?list=${spiralsPlaylistId}&rel=0&autoplay=1`}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    /> : <button type="button" className="spirals-launch-cover" aria-label="Play Spirals launch stream" onClick={() => setPlaying(true)}>
      <Image src="/assets/realms/journey/spirals-s1.webp" alt="Printed Minecraft landscape from the first Spirals stream" width={1400} height={788} sizes="(max-width:900px) 100vw, 45vw" unoptimized />
    </button>}
  </div>;
}
