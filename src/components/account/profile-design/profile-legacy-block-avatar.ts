"use client";

import { useEffect, useState } from "react";
import { profileAvatarBlocks } from "@/lib/profile-avatar.mjs";

async function pixels(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(image, 0, 0, 24, 24);
  return context.getImageData(0, 0, 24, 24).data;
}

// Earlier picker versions staged built-in blocks as uploaded WebP photos.
// Recognize only near-identical bundled images; ordinary photos stay photos.
export function useLegacyBlockAvatar(avatar: string) {
  const [match, setMatch] = useState<{ avatar: string; block: string } | null>(null);
  useEffect(() => {
    if (!avatar) return;
    let cancelled = false;
    void (async () => {
      try {
        const source = await pixels(avatar);
        for (const block of profileAvatarBlocks) {
          const reference = await pixels(`/assets/accounts/block-avatars/${block}.png`);
          let error = 0;
          for (let index = 0; index < source.length; index += 4) {
            for (let channel = 0; channel < 3; channel++) error += (source[index + channel] - reference[index + channel]) ** 2;
          }
          if (error / (24 * 24 * 3) < 55) {
            if (!cancelled) setMatch({ avatar, block });
            return;
          }
          if (cancelled) return;
        }
      } catch { /* A missing preview must not prevent editing a photo. */ }
    })();
    return () => { cancelled = true; };
  }, [avatar]);
  return match?.avatar === avatar ? match.block : null;
}
