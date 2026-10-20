"use client";

import { MorphingText } from "@/components/ui/morphing-text";

const words = ["Chronicle", "Stories", "Memories"];

export function RealmsPublicationMorph({ suspended }: { suspended: boolean }) {
  return <span className="realms-publication-words" aria-hidden="true">
    <span>The Realms</span>{" "}
    <MorphingText texts={words} className="realms-publication-morph" active={!suspended} pauseOnScroll />
  </span>;
}
