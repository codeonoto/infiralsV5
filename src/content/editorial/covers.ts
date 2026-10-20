import "server-only";
import type { PublicMedia } from "@/lib/content/types";

// Owner-approved artwork for private local review, separate from text approval.
// Do not treat this map as publication authority or source-photo rights clearance.
export const coverAssets = [
  {
    "id": "G-MC-01",
    "asset": "cover-g-mc-01",
    "file": "g-mc-01.webp",
    "alt": "Illustration of SBLOCK thinking beside racks in a Minecraft-style data center."
  },
  {
    "id": "G-MC-02",
    "asset": "cover-g-mc-02",
    "file": "g-mc-02.webp",
    "alt": "Illustration of SBLOCK holding paper while villagers craft paper from sugar cane."
  },
  {
    "id": "G-CR-01",
    "asset": "cover-g-cr-01",
    "file": "g-cr-01.webp",
    "alt": "Illustration of SBLOCK seated beside OBS and YouTube Live screens, pointing toward OBS."
  },
  {
    "id": "G-CR-02",
    "asset": "cover-g-cr-02",
    "file": "g-cr-02.webp",
    "alt": "Illustration of SBLOCK beside a thumbnail editor showing a namaste pose and FIRST STREAM text."
  },
  {
    "id": "G-ES-01",
    "asset": "cover-g-es-01",
    "file": "g-es-01.webp",
    "alt": "Illustration of SBLOCK celebrating at a mobile esports desk with three silhouette teammates."
  },
  {
    "id": "G-ES-02",
    "asset": "cover-g-es-02",
    "file": "g-es-02.webp",
    "alt": "Illustration of SBLOCK carrying a laptop and backpack toward a group on a college campus."
  },
  {
    "id": "N-ES-BMSD-2026",
    "asset": "cover-n-es-bmsd-2026",
    "file": "n-es-bmsd-2026.webp",
    "alt": "Illustration adapted from the supplied image of SOUL celebrating with their trophy."
  }
] as const;

export function approvedCover(id: string): PublicMedia | null {
  const cover = coverAssets.find(cover => cover.id === id);
  return cover ? { id: cover.asset, src: `/dev/content-c1/artwork/${cover.asset}`, mobileSrc: null, width: 1920, height: 720, alt: cover.alt, caption: "", credit: "" } : null;
}
