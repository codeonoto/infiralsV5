"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import styles from "./esports-artwork-image.module.css";

type Props = Omit<ImageProps, "src" | "onLoad" | "onError"> & { src: string };

export function EsportsArtworkImage(props: Props) {
  return <ArtworkImage key={props.src} {...props} />;
}

function ArtworkImage({ src, alt, className, unoptimized, ...props }: Props) {
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  const canOptimize = src.startsWith("/assets/") && !src.includes("?") && !src.endsWith(".svg");

  return <>
    {state !== "loaded" && <span className={styles.placeholder} data-esports-artwork-placeholder={state} aria-hidden="true" />}
    <Image {...props} src={src} alt={alt}
      className={className ? `${styles.image} ${className}` : styles.image}
      unoptimized={unoptimized ?? !canOptimize}
      data-esports-artwork={state}
      onLoad={() => setState("loaded")}
      onError={() => setState("failed")} />
  </>;
}
