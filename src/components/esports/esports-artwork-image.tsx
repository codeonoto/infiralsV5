"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import styles from "./esports-artwork-image.module.css";

type Props = Omit<ImageProps, "src" | "onLoad" | "onError"> & {
  src: string; onArtworkLoad?: (image: HTMLImageElement) => void;
};

export function EsportsArtworkImage(props: Props) {
  return <ArtworkImage key={props.src} {...props} />;
}

function ArtworkImage({ src, alt, className, unoptimized, onArtworkLoad, ...props }: Props) {
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  const [wideArtwork, setWideArtwork] = useState(false);
  const canOptimize = src.startsWith("/assets/") && !src.includes("?") && !src.endsWith(".svg");

  return <>
    {state !== "loaded" && <span className={styles.placeholder} data-esports-artwork-placeholder={state} aria-hidden="true" />}
    <Image {...props} src={src} alt={alt}
      className={className ? `${styles.image} ${className}` : styles.image}
      unoptimized={unoptimized ?? !canOptimize}
      data-esports-artwork={state}
      data-esports-artwork-wide={wideArtwork || undefined}
      data-esports-game-artwork={src.startsWith("/assets/esports/games/") || undefined}
      onLoad={({ currentTarget }) => {
        setWideArtwork(currentTarget.naturalWidth > currentTarget.naturalHeight * 2.4);
        setState("loaded");
        onArtworkLoad?.(currentTarget);
      }}
      onError={() => setState("failed")} />
  </>;
}
